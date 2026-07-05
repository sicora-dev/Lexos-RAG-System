import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import Assistant, Conversation, Message, get_db
from schemas import ConversationOut, MessageOut

router = APIRouter()


@router.get("/{assistant_id}/conversations", response_model=list[ConversationOut])
def list_conversations(assistant_id: str, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")
    convs = (
        db.query(Conversation)
        .filter(Conversation.assistant_id == assistant_id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    return convs


@router.post("/{assistant_id}/conversations", response_model=ConversationOut, status_code=201)
def create_conversation(assistant_id: str, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")

    conv = Conversation(
        id=str(uuid.uuid4())[:8],
        assistant_id=assistant_id,
        title="Nueva conversación",
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


@router.get("/{assistant_id}/conversations/{conv_id}", response_model=ConversationOut)
def get_conversation(assistant_id: str, conv_id: str, db: Session = Depends(get_db)):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conv_id, Conversation.assistant_id == assistant_id)
        .first()
    )
    if not conv:
        raise HTTPException(404, "Conversation not found")
    return conv


@router.delete("/{assistant_id}/conversations/{conv_id}", status_code=204)
def delete_conversation(assistant_id: str, conv_id: str, db: Session = Depends(get_db)):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conv_id, Conversation.assistant_id == assistant_id)
        .first()
    )
    if not conv:
        raise HTTPException(404, "Conversation not found")
    db.delete(conv)
    db.commit()


@router.get("/{assistant_id}/conversations/{conv_id}/messages", response_model=list[MessageOut])
def list_messages(assistant_id: str, conv_id: str, db: Session = Depends(get_db)):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conv_id, Conversation.assistant_id == assistant_id)
        .first()
    )
    if not conv:
        raise HTTPException(404, "Conversation not found")
    return conv.messages
