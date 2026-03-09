# 🐍 Python Builder Environment
FROM python:3.11-slim

# 🛠️ System Dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# 📂 Working Directory
WORKDIR /app

# 📦 Dependency Installation
COPY services/user_service/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 🚀 Copy the service code
COPY services/user_service/ .

# 📡 gRPC Proto Generation (Mono-repo style)
COPY shared /app/shared
RUN python -m grpc_tools.protoc -I/app/shared/protos --python_out=. --grpc_python_out=. /app/shared/protos/user.proto

# 🌍 Environment Variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1
ENV PYTHONPATH=/app

# 🏥 Port Mapping
EXPOSE 8000
EXPOSE 50051

# 🎮 Startup Command
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
