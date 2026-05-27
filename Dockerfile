# Step 1: Build React Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Step 2: Build Python Backend
FROM python:3.11-slim
WORKDIR /app/backend

# Install backend requirements
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend files
COPY backend/ ./

# Create assets folder relative to backend (so it sits at /app/assets)
RUN mkdir -p ../assets

# Copy React production build from Step 1
COPY --from=frontend-builder /app/frontend/dist ../frontend/dist

# Expose FastAPI port
EXPOSE 8000

# Start server from backend directory
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
