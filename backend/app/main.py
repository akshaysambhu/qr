import os
import shutil
import uuid
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.utils import get_local_ip, generate_qr_code

app = FastAPI(title="QR Image Viewer Backend")

# Setup CORS so the React frontend can talk to the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for local network usage
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories
BASE_DIR = Path(__file__).resolve().parent.parent.parent
ASSETS_DIR = BASE_DIR / "assets"
UPLOADS_DIR = BASE_DIR / "backend" / "uploads"

# Create directories on startup
ASSETS_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

class QRRequest(BaseModel):
    url: str
    fg_color: str = "#000000"
    bg_color: str = "#ffffff"

@app.get("/api/status")
def get_status():
    """
    Returns the network status, including the host machine's local IP address.
    """
    local_ip = get_local_ip()
    return {
        "status": "online",
        "local_ip": local_ip,
        "frontend_port": 5173,  # Standard Vite port
        "backend_port": 8000,   # Standard FastAPI port
    }

@app.get("/api/images")
def list_images():
    """
    Lists all available images in the assets/ and backend/uploads/ folders.
    """
    images = []

    # Read from root assets/ directory
    for item in ASSETS_DIR.glob("*"):
        if item.is_file() and item.suffix.lower() in [".png", ".jpg", ".jpeg", ".webp", ".gif"]:
            images.append({
                "id": f"assets_{item.name}",
                "name": item.name,
                "type": "asset",
                "size_bytes": item.stat().st_size,
            })

    # Read from backend uploads/ directory
    for item in UPLOADS_DIR.glob("*"):
        if item.is_file() and item.suffix.lower() in [".png", ".jpg", ".jpeg", ".webp", ".gif"]:
            images.append({
                "id": f"uploads_{item.name}",
                "name": item.name,
                "type": "upload",
                "size_bytes": item.stat().st_size,
            })

    return {"images": images}

@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    """
    Uploads a new image and stores it in the backend/uploads/ directory.
    """
    # Verify file is an image
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in [".png", ".jpg", ".jpeg", ".webp", ".gif"]:
        raise HTTPException(status_code=400, detail="Only PNG, JPG, JPEG, WEBP, and GIF images are supported.")

    # Create a unique filename to prevent overwrite conflicts
    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    dest_path = UPLOADS_DIR / unique_filename

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    return {
        "id": f"uploads_{unique_filename}",
        "name": file.filename,
        "filename": unique_filename,
        "type": "upload",
        "size_bytes": dest_path.stat().st_size,
    }

@app.get("/api/images/{image_id}/raw")
def get_raw_image(image_id: str):
    """
    Serves the raw image file for the given image ID.
    """
    if image_id.startswith("assets_"):
        filename = image_id.replace("assets_", "", 1)
        file_path = ASSETS_DIR / filename
    elif image_id.startswith("uploads_"):
        filename = image_id.replace("uploads_", "", 1)
        file_path = UPLOADS_DIR / filename
    else:
        raise HTTPException(status_code=404, detail="Invalid image ID format.")

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found.")

    return FileResponse(file_path)

@app.post("/api/qr")
def generate_qr(request: QRRequest):
    """
    Generates a custom QR code pointing to the specified URL.
    """
    try:
        qr_bytes = generate_qr_code(
            data=request.url,
            fg_color=request.fg_color,
            bg_color=request.bg_color
        )
        return Response(content=qr_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate QR Code: {str(e)}")

# Mount the built assets folder for styles and scripts
DIST_DIR = BASE_DIR / "frontend" / "dist"

# Mount frontend/dist/assets statically under /assets path (only if it exists)
if (DIST_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets")), name="static_assets")

@app.get("/", response_class=HTMLResponse)
async def serve_root():
    """
    Serves the root React frontend page.
    """
    index_file = DIST_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse(
            content="""
            <div style="font-family: sans-serif; padding: 3rem; text-align: center; color: #cbd5e1; background: #0f172a; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                <h2 style="font-size: 2rem; color: #f8fafc; margin-bottom: 1rem;">Frontend is not built yet.</h2>
                <p style="font-size: 1.1rem; max-width: 500px; line-height: 1.6; margin-bottom: 2rem;">
                    Please run <code>npm run build</code> inside the <code>/frontend</code> directory to package the application. 
                    Once built, the server will serve your React pages directly from this port.
                </p>
            </div>
            """,
            status_code=200
        )
    try:
        with open(index_file, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read index.html: {str(e)}")

@app.get("/{catchall:path}", response_class=HTMLResponse)
async def serve_frontend(catchall: str):
    """
    Catch-all route to serve the React built frontend index.html for single-page routing,
    ignoring API endpoints.
    """
    if catchall.startswith("api/"):
        raise HTTPException(status_code=404, detail="API route not found")
    
    index_file = DIST_DIR / "index.html"
    if not index_file.exists():
        return HTMLResponse(
            content="""
            <div style="font-family: sans-serif; padding: 3rem; text-align: center; color: #cbd5e1; background: #0f172a; min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                <h2 style="font-size: 2rem; color: #f8fafc; margin-bottom: 1rem;">Frontend is not built yet.</h2>
                <p style="font-size: 1.1rem; max-width: 500px; line-height: 1.6; margin-bottom: 2rem;">
                    Please run <code>npm run build</code> inside the <code>/frontend</code> directory to package the application. 
                    Once built, the server will serve your React pages directly from this port.
                </p>
            </div>
            """,
            status_code=200
        )
    
    try:
        with open(index_file, "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read index.html: {str(e)}")
