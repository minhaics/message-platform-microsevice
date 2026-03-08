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
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 🚀 Application Copy
COPY . .

# 🌍 Environment Variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# 🏥 Port Mapping
EXPOSE 8000

# 🎮 Startup Command
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
