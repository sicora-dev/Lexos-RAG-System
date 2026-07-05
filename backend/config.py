import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

AZURE_OPENAI_API_KEY = os.getenv("AZURE_OPENAI_API_KEY", "")
AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT", "")
AZURE_CHAT_DEPLOYMENT = os.getenv("AZURE_CHAT_DEPLOYMENT", "gpt-4o")
AZURE_EMBEDDING_DEPLOYMENT = os.getenv("AZURE_EMBEDDING_DEPLOYMENT", "text-embedding-3-small")
AZURE_API_VERSION = os.getenv("AZURE_API_VERSION", "2024-12-01-preview")

DATABASE_URL = "sqlite:///./lexos.db"
QDRANT_PATH = "./qdrant_data"
QDRANT_HOST = os.getenv("QDRANT_HOST", "")       # si está definido, usa modo servidor
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))
UPLOAD_DIR = "./uploads"
EMBEDDING_DIMENSION = 3072
CHUNK_SIZE = 512
CHUNK_OVERLAP = 64
