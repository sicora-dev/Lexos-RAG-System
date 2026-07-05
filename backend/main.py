import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import UPLOAD_DIR

os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(
    title="Léxos API",
    description="API para la aplicación de asistentes RAG multi-canal",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers import assistants, chat, conversations, documents, models  # noqa: E402

app.include_router(assistants.router, prefix="/api/assistants", tags=["Assistants"])
app.include_router(documents.router, prefix="/api/assistants", tags=["Documents"])
app.include_router(conversations.router, prefix="/api/assistants", tags=["Conversations"])
app.include_router(chat.router, prefix="/api/assistants", tags=["Chat"])
app.include_router(models.router, prefix="/api/models", tags=["Models"])


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "lexos"}
