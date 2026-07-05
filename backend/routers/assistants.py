import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import Assistant, Document, Message, get_db
from schemas import AssistantCreate, AssistantOut, AssistantUpdate
from services.vector_store import delete_collection, ensure_collection

router = APIRouter()


def _count_docs(db: Session, assistant_id: str) -> int:
    return db.query(Document).filter(Document.assistant_id == assistant_id).count()


def _count_msgs(db: Session, assistant_id: str) -> int:
    from database import Conversation

    conv_ids = [
        c.id
        for c in db.query(Conversation).filter(Conversation.assistant_id == assistant_id).all()
    ]
    if not conv_ids:
        return 0
    return db.query(Message).filter(Message.conversation_id.in_(conv_ids)).count()


def _to_out(db: Session, a: Assistant) -> AssistantOut:
    return AssistantOut(
        id=a.id,
        name=a.name,
        handle=a.handle,
        description=a.description,
        instructions=a.instructions,
        initials=a.initials,
        color=a.color,
        model=a.model,
        temperature=a.temperature,
        created_at=a.created_at,
        updated_at=a.updated_at,
        docs_count=_count_docs(db, a.id),
        messages_count=_count_msgs(db, a.id),
    )


@router.get("/", response_model=list[AssistantOut])
def list_assistants(db: Session = Depends(get_db)):
    assistants = db.query(Assistant).order_by(Assistant.created_at).all()
    return [_to_out(db, a) for a in assistants]


@router.post("/", response_model=AssistantOut, status_code=201)
def create_assistant(data: AssistantCreate, db: Session = Depends(get_db)):
    existing = db.query(Assistant).filter(Assistant.handle == data.handle).first()
    if existing:
        raise HTTPException(400, f"Handle '{data.handle}' already exists")

    assistant = Assistant(
        id=str(uuid.uuid4())[:8],
        name=data.name,
        handle=data.handle,
        description=data.description,
        instructions=data.instructions,
        initials=data.initials or data.name[:2].upper(),
        color=data.color,
        model=data.model,
        temperature=data.temperature,
    )
    db.add(assistant)
    db.commit()
    db.refresh(assistant)
    ensure_collection(assistant.id)
    return _to_out(db, assistant)


@router.get("/{assistant_id}", response_model=AssistantOut)
def get_assistant(assistant_id: str, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")
    return _to_out(db, a)


@router.put("/{assistant_id}", response_model=AssistantOut)
def update_assistant(assistant_id: str, data: AssistantUpdate, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, val in update_data.items():
        setattr(a, key, val)

    db.commit()
    db.refresh(a)
    return _to_out(db, a)


@router.delete("/{assistant_id}", status_code=204)
def delete_assistant(assistant_id: str, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")
    delete_collection(assistant_id)
    db.delete(a)
    db.commit()
