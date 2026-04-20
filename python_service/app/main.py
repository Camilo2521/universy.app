"""
FitTracker Python Service — FastAPI entry point
Puerto: 8000
Comunicación: solo desde Node.js via token HMAC interno
"""
from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.routers import health, vision, rag
from app.config import get_settings
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("fittracker.python")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    logger.info(f"⚡ FitTracker Python Service iniciando (env={settings.environment})")
    logger.info(f"   YOLO habilitado  : {settings.feature_yolo_enabled}")
    logger.info(f"   RAG habilitado   : {settings.feature_rag_enabled}")
    yield
    logger.info("🛑 Python Service apagándose")


app = FastAPI(
    title="FitTracker Vision & RAG Service",
    version="2.0.0",
    description="Microservicio interno: YOLOv8 + RAG. Solo accesible desde Node.js.",
    docs_url="/docs" if get_settings().environment == "development" else None,
    redoc_url=None,
    lifespan=lifespan,
)

# Routers
app.include_router(health.router)
app.include_router(vision.router)
app.include_router(rag.router)
