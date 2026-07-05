import os
import re
import uuid
from threading import Thread

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy.orm import Session

from config import UPLOAD_DIR
from database import Assistant, Document, get_db
from schemas import DocumentOut
from services.chunking import chunk_text, extract_text, format_file_size
from services.embeddings import embed_texts
from services.vector_store import delete_doc_vectors, upsert_chunks

router = APIRouter()

UPLOAD_DIR_RESOLVED = os.path.realpath(UPLOAD_DIR)


def _sanitize_filename(filename: str) -> str:
    """Strip path components and dangerous characters from a user-supplied filename."""
    name = os.path.basename(filename)
    name = re.sub(r"[^\w.\-()]", "_", name)
    return name or "file"


def _safe_path_within(filepath: str, base_dir: str) -> str:
    """Resolve a path and ensure it stays within base_dir. Raises on traversal."""
    resolved = os.path.realpath(filepath)
    if not resolved.startswith(os.path.realpath(base_dir) + os.sep) and resolved != os.path.realpath(base_dir):
        raise HTTPException(400, "Invalid file path")
    return resolved


def _process_document(doc_id: str, assistant_id: str, filename: str, file_bytes: bytes):
    from database import SessionLocal

    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            return

        text, pages = extract_text(filename, file_bytes)
        doc.pages = pages
        doc.progress = 30
        db.commit()

        chunks = chunk_text(text)
        doc.chunks = len(chunks)
        doc.progress = 50
        db.commit()

        if chunks:
            batch_size = 20
            for i in range(0, len(chunks), batch_size):
                batch = chunks[i : i + batch_size]
                embeddings = embed_texts(batch)
                upsert_chunks(assistant_id, doc_id, filename, batch, embeddings)
                progress = min(95, 50 + int((i + len(batch)) / len(chunks) * 45))
                doc.progress = progress
                db.commit()

        doc.status = "indexed"
        doc.progress = 100
        db.commit()
    except Exception as e:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = f"error: {str(e)[:100]}"
            db.commit()
    finally:
        db.close()


@router.get("/{assistant_id}/documents", response_model=list[DocumentOut])
def list_documents(assistant_id: str, db: Session = Depends(get_db)):
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")
    docs = db.query(Document).filter(Document.assistant_id == assistant_id).order_by(Document.uploaded_at).all()
    return docs


@router.post("/{assistant_id}/documents", response_model=DocumentOut, status_code=201)
async def upload_document(assistant_id: str, file: UploadFile, db: Session = Depends(get_db)):
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", assistant_id):
        raise HTTPException(400, "Invalid assistant ID")
    a = db.query(Assistant).filter(Assistant.id == assistant_id).first()
    if not a:
        raise HTTPException(404, "Assistant not found")

    allowed_ext = {".pdf", ".docx", ".pptx", ".txt", ".md", ".markdown"}
    original_name = file.filename or "file.txt"
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(400, f"Unsupported file type: {ext}. Allowed: {', '.join(allowed_ext)}")

    file_bytes = await file.read()
    file_size = len(file_bytes)

    doc_id = str(uuid.uuid4())[:8]
    display_name = _sanitize_filename(original_name)

    safe_assistant_id = re.sub(r"[^a-zA-Z0-9_-]", "", assistant_id)
    disk_filename = f"{doc_id}{ext}"
    upload_path = os.path.join(UPLOAD_DIR_RESOLVED, safe_assistant_id)
    os.makedirs(upload_path, exist_ok=True)
    file_path = _safe_path_within(os.path.join(upload_path, disk_filename), UPLOAD_DIR_RESOLVED)
    with open(file_path, "wb") as f:
        f.write(file_bytes)

    doc = Document(
        id=doc_id,
        assistant_id=assistant_id,
        name=display_name,
        size=format_file_size(file_size),
        pages=0,
        chunks=0,
        status="processing",
        progress=10,
        file_path=file_path,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    thread = Thread(
        target=_process_document,
        args=(doc_id, assistant_id, display_name, file_bytes),
        daemon=True,
    )
    thread.start()

    return doc


@router.get("/{assistant_id}/documents/{doc_id}", response_model=DocumentOut)
def get_document(assistant_id: str, doc_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.assistant_id == assistant_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")
    return doc


@router.delete("/{assistant_id}/documents/{doc_id}", status_code=204)
def delete_document(assistant_id: str, doc_id: str, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.assistant_id == assistant_id).first()
    if not doc:
        raise HTTPException(404, "Document not found")

    delete_doc_vectors(assistant_id, doc_id)

    if doc.file_path:
        resolved = os.path.realpath(doc.file_path)
        if resolved.startswith(UPLOAD_DIR_RESOLVED + os.sep) and os.path.exists(resolved):
            os.remove(resolved)

    db.delete(doc)
    db.commit()
