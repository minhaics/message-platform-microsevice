import uuid
import json
import aio_pika
from typing import Optional
import redis

from fastapi import APIRouter, Depends, HTTPException, Header, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_, delete

from src.core.config import settings
from src.core.database import get_db
from src.models.user import Profile, Friendship, FriendshipStatus, BlockedUser
from src.schemas.user import (
    FriendRequestOut,
    MessageResponse,
    ProfileOut,
    SyncProfileRequest,
)

router = APIRouter(prefix="/user", tags=["Social"])

redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True,
)


def _relationship_cache_keys(user_a: str, user_b: str) -> list[str]:
    return [
        f"friendship:{user_a}:{user_b}",
        f"friendship:{user_b}:{user_a}",
    ]


def invalidate_relationship_cache(user_a: str, user_b: str) -> None:
    try:
        redis_client.delete(*_relationship_cache_keys(user_a, user_b))
    except redis.RedisError:
        pass

async def emit_event(routing_key: str, payload: dict):
    try:
        connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        async with connection:
            channel = await connection.channel()
            exchange = await channel.declare_exchange("messenger_events", aio_pika.ExchangeType.TOPIC)
            
            message = aio_pika.Message(
                body=json.dumps(payload).encode(),
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT
            )
            await exchange.publish(message, routing_key=routing_key)
    except Exception as e:
        print(f"❌ RabbitMQ Publish Error: {e}")

@router.get("/search", response_model=list[ProfileOut])
async def search_users(
    q: Optional[str] = Query(default=None),
    username: Optional[str] = Query(default=None),
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    keyword = (q or username or "").strip()
    if len(keyword) < 2:
        raise HTTPException(status_code=422, detail="Search term must have at least 2 characters.")

    search_query = select(Profile).filter(
        or_(
            Profile.username.ilike(f"%{keyword}%"),
            Profile.display_name.ilike(f"%{keyword}%"),
            Profile.phone_number.ilike(f"%{keyword}%"),
        )
    )

    if user_id:
        try:
            search_query = search_query.filter(Profile.id != uuid.UUID(user_id))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid requester UUID format.")

    res = await db.execute(search_query.limit(20))
    return res.scalars().all()

@router.get("/profile/{user_id}", response_model=ProfileOut)
async def get_profile(user_id: str, db: AsyncSession = Depends(get_db)):
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user id format.")

    res = await db.execute(select(Profile).filter(Profile.id == uid))
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("/friend/request", response_model=MessageResponse)
async def send_friend_request(
    friend_id: str, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing requester identity.")

    try:
        requester_uuid = uuid.UUID(user_id)
        friend_uuid = uuid.UUID(friend_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    if requester_uuid == friend_uuid:
        raise HTTPException(status_code=400, detail="Cannot friend self.")

    target_profile_res = await db.execute(select(Profile).filter(Profile.id == friend_uuid))
    if target_profile_res.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Target user profile not found.")

    block_res = await db.execute(
        select(BlockedUser).filter(
            or_(
                and_(BlockedUser.user_id == requester_uuid, BlockedUser.blocked_id == friend_uuid),
                and_(BlockedUser.user_id == friend_uuid, BlockedUser.blocked_id == requester_uuid),
            )
        )
    )
    if block_res.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Friend request is not allowed due to block settings.")

    existing_res = await db.execute(
        select(Friendship).filter(
            or_(
                and_(Friendship.requestor_id == requester_uuid, Friendship.receiver_id == friend_uuid),
                and_(Friendship.requestor_id == friend_uuid, Friendship.receiver_id == requester_uuid),
            )
        )
    )
    existing_friendship = existing_res.scalar_one_or_none()
    if existing_friendship:
        if existing_friendship.status == FriendshipStatus.ACCEPTED:
            raise HTTPException(status_code=409, detail="Already friends.")
        if (
            existing_friendship.status == FriendshipStatus.PENDING
            and existing_friendship.requestor_id == friend_uuid
            and existing_friendship.receiver_id == requester_uuid
        ):
            existing_friendship.status = FriendshipStatus.ACCEPTED
            await db.commit()
            invalidate_relationship_cache(str(requester_uuid), str(friend_uuid))
            return {"message": "Friend request accepted."}
        raise HTTPException(status_code=409, detail="Friend request already exists.")

    new_request = Friendship(
        requestor_id=requester_uuid,
        receiver_id=friend_uuid
    )
    db.add(new_request)
    await db.commit()
    invalidate_relationship_cache(str(requester_uuid), str(friend_uuid))
    
    await emit_event("notify.friend_request", {
        "type": "FRIEND_REQUEST",
        "receiver_id": friend_id,
        "sender_id": user_id,
        "message": f"User {user_id} requested friendship"
    })
    return {"message": "Sent"}

@router.post("/friend/accept", response_model=MessageResponse)
async def accept_request(
    requestor_id: str, 
    user_id: str = Header(None, alias="X-User-ID"), 
    db: AsyncSession = Depends(get_db)
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing receiver identity.")

    try:
        requestor_uuid = uuid.UUID(requestor_id)
        receiver_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    res = await db.execute(select(Friendship).filter(
        (Friendship.requestor_id == requestor_uuid) &
        (Friendship.receiver_id == receiver_uuid)
    ))
    friendship = res.scalar_one_or_none()
    if not friendship:
        raise HTTPException(status_code=404, detail="Friend request not found.")
    if friendship.status == FriendshipStatus.ACCEPTED:
        return {"message": "Already accepted."}
    
    friendship.status = FriendshipStatus.ACCEPTED
    await db.commit()
    invalidate_relationship_cache(str(requestor_uuid), str(receiver_uuid))
    return {"message": "Accepted"}


@router.post("/friend/decline", response_model=MessageResponse)
async def decline_request(
    requestor_id: str,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing receiver identity.")

    try:
        requestor_uuid = uuid.UUID(requestor_id)
        receiver_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    res = await db.execute(
        select(Friendship).filter(
            Friendship.requestor_id == requestor_uuid,
            Friendship.receiver_id == receiver_uuid,
            Friendship.status == FriendshipStatus.PENDING,
        )
    )
    friendship = res.scalar_one_or_none()
    if not friendship:
        raise HTTPException(status_code=404, detail="Friend request not found.")

    await db.delete(friendship)
    await db.commit()
    invalidate_relationship_cache(str(requestor_uuid), str(receiver_uuid))
    return {"message": "Declined"}


@router.get("/friend/requests", response_model=list[FriendRequestOut])
async def list_pending_requests(
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")

    try:
        receiver_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    res = await db.execute(
        select(Friendship).filter(
            Friendship.receiver_id == receiver_uuid,
            Friendship.status == FriendshipStatus.PENDING,
        )
    )
    pending = res.scalars().all()
    if not pending:
        return []

    requestor_ids = [item.requestor_id for item in pending]
    profile_res = await db.execute(select(Profile).filter(Profile.id.in_(requestor_ids)))
    profiles = {profile.id: profile for profile in profile_res.scalars().all()}

    return [
        {
            "requestor_id": item.requestor_id,
            "receiver_id": item.receiver_id,
            "status": item.status.value,
            "username": profiles.get(item.requestor_id).username if profiles.get(item.requestor_id) else None,
            "display_name": profiles.get(item.requestor_id).display_name if profiles.get(item.requestor_id) else None,
            "avatar_url": profiles.get(item.requestor_id).avatar_url if profiles.get(item.requestor_id) else None,
        }
        for item in pending
    ]


@router.get("/friend/list", response_model=list[ProfileOut])
async def list_friends(
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")

    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    friendship_res = await db.execute(
        select(Friendship).filter(
            Friendship.status == FriendshipStatus.ACCEPTED,
            or_(Friendship.requestor_id == uid, Friendship.receiver_id == uid),
        )
    )
    friendships = friendship_res.scalars().all()
    friend_ids = [
        item.receiver_id if item.requestor_id == uid else item.requestor_id
        for item in friendships
    ]
    if not friend_ids:
        return []

    profile_res = await db.execute(select(Profile).filter(Profile.id.in_(friend_ids)))
    return profile_res.scalars().all()


@router.get("/suggestions", response_model=list[ProfileOut])
async def list_suggestions(
    limit: int = Query(default=10, ge=1, le=50),
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")

    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    excluded_ids: set[uuid.UUID] = {uid}

    friendship_res = await db.execute(
        select(Friendship).filter(
            or_(Friendship.requestor_id == uid, Friendship.receiver_id == uid),
        )
    )
    for relation in friendship_res.scalars().all():
        if relation.requestor_id == uid:
            excluded_ids.add(relation.receiver_id)
        else:
            excluded_ids.add(relation.requestor_id)

    blocked_res = await db.execute(
        select(BlockedUser).filter(
            or_(BlockedUser.user_id == uid, BlockedUser.blocked_id == uid),
        )
    )
    for relation in blocked_res.scalars().all():
        if relation.user_id == uid:
            excluded_ids.add(relation.blocked_id)
        else:
            excluded_ids.add(relation.user_id)

    res = await db.execute(
        select(Profile)
        .filter(~Profile.id.in_(list(excluded_ids)))
        .order_by(Profile.username.asc())
        .limit(limit)
    )
    return res.scalars().all()


@router.post("/friend/block", response_model=MessageResponse)
async def block_user(
    target_id: str,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")

    try:
        uid = uuid.UUID(user_id)
        target_uuid = uuid.UUID(target_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    if uid == target_uuid:
        raise HTTPException(status_code=400, detail="Cannot block self.")

    existing_block_res = await db.execute(
        select(BlockedUser).filter(BlockedUser.user_id == uid, BlockedUser.blocked_id == target_uuid)
    )
    if existing_block_res.scalar_one_or_none() is None:
        db.add(BlockedUser(user_id=uid, blocked_id=target_uuid))

    await db.execute(
        delete(Friendship).where(
            or_(
                and_(Friendship.requestor_id == uid, Friendship.receiver_id == target_uuid),
                and_(Friendship.requestor_id == target_uuid, Friendship.receiver_id == uid),
            )
        )
    )
    await db.commit()
    invalidate_relationship_cache(str(uid), str(target_uuid))
    await emit_event("social.blocked", {"user_id": str(uid), "target_id": str(target_uuid)})
    return {"message": "Blocked"}


@router.post("/friend/unfriend", response_model=MessageResponse)
async def unfriend_user(
    target_id: str,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not user_id:
        raise HTTPException(status_code=401, detail="Missing user identity.")

    try:
        uid = uuid.UUID(user_id)
        target_uuid = uuid.UUID(target_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    await db.execute(
        delete(Friendship).where(
            Friendship.status == FriendshipStatus.ACCEPTED,
            or_(
                and_(Friendship.requestor_id == uid, Friendship.receiver_id == target_uuid),
                and_(Friendship.requestor_id == target_uuid, Friendship.receiver_id == uid),
            ),
        )
    )
    await db.commit()
    invalidate_relationship_cache(str(uid), str(target_uuid))
    return {"message": "Unfriended"}

@router.post("/sync-profile", response_model=ProfileOut)
async def sync_profile(
    user_data: SyncProfileRequest,
    user_id: str = Header(None, alias="X-User-ID"),
    db: AsyncSession = Depends(get_db)
):
    if not user_id and not user_data.id:
        raise HTTPException(status_code=400, detail="Missing user identifier for profile sync.")

    try:
        uid = uuid.UUID(user_id) if user_id else user_data.id
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID format.")

    res = await db.execute(select(Profile).filter(Profile.id == uid))
    profile = res.scalar_one_or_none()
    
    if not profile:
        profile = Profile(
            id=uid,
            username=user_data.username,
            phone_number=user_data.phone_number,
            display_name=user_data.display_name or user_data.username,
            bio=user_data.bio,
            avatar_url=user_data.avatar_url,
            is_public=user_data.is_public,
        )
        db.add(profile)
    else:
        profile.username = user_data.username
        profile.phone_number = user_data.phone_number or profile.phone_number
        profile.display_name = user_data.display_name or profile.display_name
        profile.bio = user_data.bio if user_data.bio is not None else profile.bio
        profile.avatar_url = user_data.avatar_url or profile.avatar_url
        profile.is_public = user_data.is_public

    await db.commit()
    await db.refresh(profile)
    return profile
