from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class AssistantCreate(BaseModel):
    name: str
    handle: str
    description: str = ""
    instructions: str = ""
    initials: str = ""
    color: str = "#c2410c"
    model: str = "gpt-4o"
    temperature: float = 0.2


class AssistantUpdate(BaseModel):
    name: Optional[str] = None
    handle: Optional[str] = None
    description: Optional[str] = None
    instructions: Optional[str] = None
    initials: Optional[str] = None
    color: Optional[str] = None
    model: Optional[str] = None
    temperature: Optional[float] = None


class AssistantOut(BaseModel):
    id: str
    name: str
    handle: str
    description: str
    instructions: str
    initials: str
    color: str
    model: str
    temperature: float
    created_at: datetime
    updated_at: datetime
    docs_count: int = 0
    messages_count: int = 0

    model_config = {"from_attributes": True}


class DocumentOut(BaseModel):
    id: str
    assistant_id: str
    name: str
    size: str
    pages: int
    chunks: int
    status: str
    progress: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    id: str
    assistant_id: str
    title: str
    preview: str
    pinned: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    id: int
    conversation_id: str
    role: str
    content: str
    citations: str  # JSON string
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class Citation(BaseModel):
    n: int
    doc: str
    page: int
    chunk: str
    excerpt: str
