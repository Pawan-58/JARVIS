"""
JARVIS Neural Core FastAPI Server v17.0 - GOLD MASTER
The ultimate production-ready orchestrator for Advanced AI.
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import json
import asyncio
import logging
import sys
import os
from datetime import datetime
from dotenv import load_dotenv

# FORCE LOAD DOTENV BEFORE ANYTHING ELSE
load_dotenv()

# Import the Advanced Engine
try:
    from jarvis_engine_advanced import AdvancedJarvisEngine
except Exception as e:
    print(f"[FATAL ERROR] Failed to load Advanced Engine: {e}")
    sys.exit(1)

# Logging configuration
logging.basicConfig(
    level=logging.INFO,
    format='[%(asctime)s] %(levelname)s - %(message)s'
)
logger = logging.getLogger("JarvisCore")

# Initialize FastAPI
app = FastAPI(
    title="JARVIS Neural Core v17.0",
    description="The Ultimate Advanced AI Assistant Orchestrator",
    version="17.0"
)

# CORS Policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    """Manages all real-time WebSocket traffic."""
    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self.stats = {
            "total_connected": 0,
            "messages_processed": 0,
            "uptime_start": datetime.now()
        }

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.stats["total_connected"] += 1
        logger.info(f"[WS] New link established. Active: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"[WS] Link severed. Active: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        dead_links = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
                self.stats["messages_processed"] += 1
            except Exception:
                dead_links.append(connection)
        for link in dead_links: self.disconnect(link)

# Core state initialization
manager = ConnectionManager()
PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))

try:
    logger.info("[INIT] Booting Advanced JARVIS Engine...")
    jarvis = AdvancedJarvisEngine(broadcast_callback=manager.broadcast)
    logger.info("[SUCCESS] Neural Core Online. v17.0 operational.")
except Exception as e:
    logger.error(f"[FAILURE] Engine boot failed: {e}")
    sys.exit(1)

# ==========================================
# STATIC ARCHITECTURE
# ==========================================

@app.get("/")
async def serve_index():
    return FileResponse(os.path.join(PROJECT_DIR, "index.html"))

@app.get("/script.js")
async def serve_script():
    return FileResponse(os.path.join(PROJECT_DIR, "script.js"))

@app.get("/style.css")
async def serve_style():
    return FileResponse(os.path.join(PROJECT_DIR, "style.css"))

# ==========================================
# DIAGNOSTICS & API
# ==========================================

@app.get("/health", tags=["System"])
async def get_health():
    uptime = (datetime.now() - manager.stats["uptime_start"]).total_seconds()
    return {
        "status": "ready",
        "version": "17.0",
        "engine": "Advanced v17",
        "uptime": f"{uptime:.1f}s",
        "active_links": len(manager.active_connections)
    }

@app.get("/stats", tags=["System"])
async def get_stats():
    uptime = (datetime.now() - manager.stats["uptime_start"]).total_seconds()
    return {
        "server_metrics": {
            "total_connections": manager.stats["total_connected"],
            "messages_processed": manager.stats["messages_processed"],
            "uptime_minutes": round(uptime / 60, 2)
        },
        "engine_context": {
            "history_size": len(jarvis.history),
            "kb_entries": len(jarvis.knowledge_base)
        },
        "timestamp": datetime.now().isoformat()
    }

# ==========================================
# REAL-TIME ORCHESTRATOR
# ==========================================

@app.websocket("/ws/orchestrator")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Welcome sequence
        await websocket.send_json({
            "type": "WELCOME",
            "payload": {
                "message": "Welcome to JARVIS v17.0 (Advanced)",
                "features": ["NLP", "Emotion HUD Sync", "Bilingual Support"]
            }
        })
        
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            mtype = message.get("type")
            
            if mtype == "START_TASK":
                prompt = message.get("payload", "")
                lang = message.get("language", "en-US")
                asyncio.create_task(jarvis.run_task(prompt, language=lang))
            
            elif mtype == "PING":
                await websocket.send_json({"type": "PONG", "timestamp": str(datetime.now())})
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"[WS ERROR] {e}")
        manager.disconnect(websocket)

# ==========================================
# APP LAUNCH
# ==========================================

@app.on_event("startup")
async def startup():
    logger.info("[BOOT] JARVIS Neural Core v17.0 Starting...")
    logger.info(f"[BOOT] Server running at http://localhost:8000")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("JARVIS_PORT", "8000"))
    host = os.getenv("JARVIS_HOST", "127.0.0.1")
    logger.info(f"Starting server on {host}:{port}")
    try:
        uvicorn.run(app, host=host, port=port)
    except OSError as e:
        logger.error(f"Port binding error: {e}. Trying next available port...")
        fallback_port = port + 1
        uvicorn.run(app, host=host, port=fallback_port)

