import grpc
import uuid
import json
import redis
from sqlalchemy.future import select
from sqlalchemy import or_, and_
from src.core.database import async_session
from src.core.config import settings
from src.models.user import Friendship, FriendshipStatus, BlockedUser
import user_pb2
import user_pb2_grpc

redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True,
)


def _cache_key(user_id: str, target_id: str) -> str:
    return f"friendship:{user_id}:{target_id}"


def _set_pair_cache(user_id: str, target_id: str, payload: dict) -> None:
    for key in (_cache_key(user_id, target_id), _cache_key(target_id, user_id)):
        redis_client.setex(key, settings.FRIEND_CACHE_TTL_SECONDS, json.dumps(payload))


class UserServicer(user_pb2_grpc.UserServiceServicer):
    async def CheckFriendship(self, request, context):
        """Check if two users can communicate based on friendship status."""
        cache_key = _cache_key(request.user_id, request.target_id)
        try:
            cached = redis_client.get(cache_key)
            if cached:
                payload = json.loads(cached)
                return user_pb2.FriendshipResponse(
                    is_friend=payload.get("is_friend", False),
                    is_blocked=payload.get("is_blocked", False),
                    status=payload.get("status", "none"),
                )
        except redis.RedisError:
            pass

        async with async_session() as session:
            try:
                u_id = uuid.UUID(request.user_id)
                t_id = uuid.UUID(request.target_id)

                block_query = select(BlockedUser).filter(
                    or_(
                        and_(BlockedUser.user_id == u_id, BlockedUser.blocked_id == t_id),
                        and_(BlockedUser.user_id == t_id, BlockedUser.blocked_id == u_id),
                    )
                )
                block_res = await session.execute(block_query)
                if block_res.scalar_one_or_none():
                    payload = {"is_friend": False, "is_blocked": True, "status": "blocked"}
                    try:
                        _set_pair_cache(request.user_id, request.target_id, payload)
                    except redis.RedisError:
                        pass
                    return user_pb2.FriendshipResponse(**payload)
                
                # Check bidirectional friendship
                query = select(Friendship).filter(
                    ((Friendship.requestor_id == u_id) & (Friendship.receiver_id == t_id)) |
                    ((Friendship.requestor_id == t_id) & (Friendship.receiver_id == u_id))
                )
                res = await session.execute(query)
                friendship = res.scalar_one_or_none()
                
                if not friendship:
                    payload = {"is_friend": False, "is_blocked": False, "status": "none"}
                    try:
                        _set_pair_cache(request.user_id, request.target_id, payload)
                    except redis.RedisError:
                        pass
                    return user_pb2.FriendshipResponse(is_friend=False, is_blocked=False, status="none")
                
                is_accepted = friendship.status == FriendshipStatus.ACCEPTED
                is_blocked = friendship.status == FriendshipStatus.BLOCKED

                payload = {
                    "is_friend": is_accepted,
                    "is_blocked": is_blocked,
                    "status": friendship.status.value,
                }
                try:
                    _set_pair_cache(request.user_id, request.target_id, payload)
                except redis.RedisError:
                    pass

                return user_pb2.FriendshipResponse(
                    is_friend=payload["is_friend"],
                    is_blocked=payload["is_blocked"],
                    status=payload["status"],
                )
            except Exception as e:
                context.set_code(grpc.StatusCode.INTERNAL)
                context.set_details(str(e))
                return user_pb2.FriendshipResponse()

async def serve_grpc():
    server = grpc.aio.server()
    user_pb2_grpc.add_UserServiceServicer_to_server(UserServicer(), server)
    server.add_insecure_port('[::]:50051')
    print("🚀 gRPC User Server starting on port 50051...")
    await server.start()
    await server.wait_for_termination()
