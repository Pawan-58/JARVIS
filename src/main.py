"""
JARVIS Neural Core FastAPI Server v17.0 - GOLD MASTER
The ultimate production-ready orchestrator for Advanced AI.
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import os
from datetime import datetime
from dotenv import load_dotenv
import uvicorn
import json
from jarvis_engine_advanced import AdvancedJarvisEngine

load_dotenv()

# Pre-load the heavy Advanced AI engine globally
jarvis_engine = AdvancedJarvisEngine()

# Initialize FastAPI app
app = FastAPI(
    title="JARVIS Neural Core v17.0",
    description="The Ultimate Advanced AI Assistant Orchestrator",
    version="17.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")
app.mount("/static", StaticFiles(directory=os.path.join(FRONTEND_DIR, "static")), name="static")

# Routes
@app.get("/")
async def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))

@app.get("/health", tags=["System"])
async def health():
    uptime = (datetime.now() - datetime.fromtimestamp(os.stat(__file__).st_ctime)).total_seconds()
    return {
        "status": "ready",
        "version": "17.0",
        "uptime": f"{uptime:.1f}s"
    }

@app.get("/script.js")
async def serve_script():
    return FileResponse(os.path.join(FRONTEND_DIR, "script.js"))

@app.get("/style.css")
async def serve_style():
    return FileResponse(os.path.join(FRONTEND_DIR, "style.css"))

# WebSocket endpoint
@app.websocket("/ws/orchestrator")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    async def broadcast(msg: dict):
        try:
            await websocket.send_json(msg)
        except Exception as e:
            print(f"Broadcast error: {e}")

    await broadcast({
        "type": "WELCOME",
        "payload": {"message": "JARVIS Neural Engine Online. Connected."}
    })

    try:
        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                msg_type = payload.get("type")
                
                if msg_type == "START_TASK":
                    prompt = payload.get("payload", "")
                    lang = payload.get("language", "en-US")
                    
                    jarvis_engine.broadcast = broadcast
                    await jarvis_engine.run_task(prompt, language=lang)
                elif msg_type == "PING":
                    await broadcast({"type": "PONG", "payload": {"cpu": 15, "latency": 20}})
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        print("WebSocket disconnected")

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)