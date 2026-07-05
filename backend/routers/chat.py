import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import Assistant, Conversation, Message, get_db
from schemas import ChatRequest, MessageOut
from services.rag import generate_response, generate_response_stream

router = APIRouter()


@router.post("/{assistant_id}/chat", response_model=MessageOut)
def chat(assistant_id: str, req: ChatRequest, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(404, "Assistant not found")

    if req.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == req.conversation_id).first()
        if not conv:
            raise HTTPException(404, "Conversation not found")
    else:
        conv = Conversation(
            id=str(uuid.uuid4())[:8],
            assistant_id=assistant_id,
            title=req.message[:50],
            preview=req.message[:80],
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    user_msg = Message(
        conversation_id=conv.id,
        role="user",
        content=req.message,
        citations="[]",
    )
    db.add(user_msg)
    db.commit()

    history = [
        {"role": m.role, "content": m.content}
        for m in db.query(Message)
        .filter(Message.conversation_id == conv.id)
        .order_by(Message.created_at)
        .all()
    ]

    answer, citations = generate_response(
        assistant_id=assistant.id,
        instructions=assistant.instructions,
        temperature=assistant.temperature,
        history=history[:-1],
        user_message=req.message,
    )

    assistant_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content=answer,
        citations=json.dumps(citations),
    )
    db.add(assistant_msg)

    if len(history) <= 2:
        conv.title = req.message[:50]
    conv.preview = answer[:80]
    db.commit()
    db.refresh(assistant_msg)

    return assistant_msg


@router.post("/{assistant_id}/chat/stream")
def chat_stream(assistant_id: str, req: ChatRequest, db: Session = Depends(get_db)):
    assistant = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not assistant:
        raise HTTPException(404, "Assistant not found")

    if req.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == req.conversation_id).first()
        if not conv:
            raise HTTPException(404, "Conversation not found")
    else:
        conv = Conversation(
            id=str(uuid.uuid4())[:8],
            assistant_id=assistant_id,
            title=req.message[:50],
            preview=req.message[:80],
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    user_msg = Message(
        conversation_id=conv.id,
        role="user",
        content=req.message,
        citations="[]",
    )
    db.add(user_msg)
    db.commit()

    history = [
        {"role": m.role, "content": m.content}
        for m in db.query(Message)
        .filter(Message.conversation_id == conv.id)
        .order_by(Message.created_at)
        .all()
    ]

    conv_id = conv.id
    a_id = assistant.id
    a_instructions = assistant.instructions
    a_temp = assistant.temperature

    def event_stream():
        full_answer = ""
        citations = []

        for line in generate_response_stream(
            assistant_id=a_id,
            instructions=a_instructions,
            temperature=a_temp,
            history=history[:-1],
            user_message=req.message,
        ):
            data = json.loads(line)
            if data["type"] == "done":
                full_answer = data["content"]
                citations = data.get("citations", [])
            yield f"data: {line}\n\n"

        from database import SessionLocal

        save_db = SessionLocal()
        try:
            assistant_msg = Message(
                conversation_id=conv_id,
                role="assistant",
                content=full_answer,
                citations=json.dumps(citations),
            )
            save_db.add(assistant_msg)
            c = save_db.query(Conversation).filter(Conversation.id == conv_id).first()
            if c:
                c.preview = full_answer[:80]
            save_db.commit()
            save_db.refresh(assistant_msg)
            yield f"data: {json.dumps({'type': 'saved', 'message_id': assistant_msg.id, 'conversation_id': conv_id})}\n\n"
        finally:
            save_db.close()

    return StreamingResponse(event_stream(), media_type="text/event-stream")
