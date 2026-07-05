import io
import os

import tiktoken

from config import CHUNK_OVERLAP, CHUNK_SIZE

enc = tiktoken.get_encoding("cl100k_base")


def count_tokens(text: str) -> int:
    return len(enc.encode(text))


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    tokens = enc.encode(text)
    chunks = []
    start = 0
    while start < len(tokens):
        end = start + chunk_size
        chunk_tokens = tokens[start:end]
        chunk_str = enc.decode(chunk_tokens).strip()
        if chunk_str:
            chunks.append(chunk_str)
        start += chunk_size - overlap
    return chunks


def extract_text_from_pdf(file_bytes: bytes) -> tuple[str, int]:
    from PyPDF2 import PdfReader

    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages.append(text)
    return "\n\n".join(pages), len(reader.pages)


def extract_text_from_docx(file_bytes: bytes) -> tuple[str, int]:
    from docx import Document

    doc = Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    text = "\n\n".join(paragraphs)
    page_estimate = max(1, len(text) // 3000)
    return text, page_estimate


def extract_text_from_pptx(file_bytes: bytes) -> tuple[str, int]:
    from pptx import Presentation

    prs = Presentation(io.BytesIO(file_bytes))
    slides_text = []
    for slide in prs.slides:
        texts = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                texts.append(shape.text)
        if texts:
            slides_text.append("\n".join(texts))
    return "\n\n".join(slides_text), len(prs.slides)


def extract_text_from_txt(file_bytes: bytes) -> tuple[str, int]:
    text = file_bytes.decode("utf-8", errors="replace")
    page_estimate = max(1, len(text) // 3000)
    return text, page_estimate


def extract_text(filename: str, file_bytes: bytes) -> tuple[str, int]:
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_bytes)
    elif ext == ".docx":
        return extract_text_from_docx(file_bytes)
    elif ext == ".pptx":
        return extract_text_from_pptx(file_bytes)
    elif ext in (".txt", ".md", ".markdown"):
        return extract_text_from_txt(file_bytes)
    else:
        return extract_text_from_txt(file_bytes)


def format_file_size(size_bytes: int) -> str:
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.0f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
