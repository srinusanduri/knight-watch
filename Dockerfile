FROM python:3.12-slim

WORKDIR /app

# Install Node.js for frontend build
RUN apt-get update && apt-get install -y --no-install-recommends nodejs npm && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy everything
COPY . .

# Build frontend (output goes to app/static/dist/)
RUN cd frontend && npm install && npm run build

EXPOSE 8585

CMD ["gunicorn", "--bind", "0.0.0.0:8585", "--workers", "1", "--threads", "2", "app.main:create_app()"]
