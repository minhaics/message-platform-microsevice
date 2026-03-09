import grpc
import os
import user_pb2
import user_pb2_grpc

USER_SERVICE_GRPC = os.getenv("USER_SERVICE_GRPC", "user-service:50051")

class UserServiceClient:
    def __init__(self):
        self.channel = grpc.aio.insecure_channel(USER_SERVICE_GRPC)
        self.stub = user_pb2_grpc.UserServiceStub(self.channel)

    async def can_message(self, user_id: str, target_id: str) -> bool:
        """Check with User Service if communication is allowed."""
        try:
            request = user_pb2.FriendshipRequest(user_id=user_id, target_id=target_id)
            response = await self.stub.CheckFriendship(request)
            
            # Big Tech Logic: 
            # 1. If blocked -> Never
            # 2. If friends (accepted) -> Always
            # 3. If strangers -> Only if we want to allow 'unfriended' messaging (Design says gRPC check)
            # Let's stick to 'Must be friends' for strict mode as per your design.
            if response.is_blocked:
                return False
            
            return response.is_friend
        except Exception as e:
            print(f"❌ gRPC Client Error: {e}")
            # Fallback: In high-availability, we might fail-open or fail-close.
            return False 

user_client = UserServiceClient()
