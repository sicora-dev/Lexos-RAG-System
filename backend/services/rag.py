import json

from openai import AzureOpenAI

from config import (
    AZURE_API_VERSION,
    AZURE_CHAT_DEPLOYMENT,
    AZURE_OPENAI_API_KEY,
    AZURE_OPENAI_ENDPOINT,
)
from services.embeddings import embed_query
from services.vector_store import search

_client = None


def get_chat_client() -> AzureOpenAI:
    global _client
    if _client is None:
        _client = AzureOpenAI(
            api_key=AZURE_OPENAI_API_KEY,
            api_version=AZURE_API_VERSION,
            azure_endpoint=AZURE_OPENAI_ENDPOINT,
        )
    return _client


def retrieve_context(assistant_id: str, query: str, top_k: int = 6) -> list[dict]:
    query_embedding = embed_query(query)
    results = search(assistant_id, query_embedding, top_k=top_k)
    return results


def build_prompt(
    instructions: str,
    context_chunks: list[dict],
    history: list[dict],
    user_message: str,
) -> list[dict]:
    context_text = ""
    if context_chunks:
        for i, chunk in enumerate(context_chunks, 1):
            context_text += f"\n[{i}] Documento: {chunk['doc_name']} | Página ~{chunk['page']} | Fragmento §{chunk['chunk_index']+1}\n{chunk['chunk_text']}\n"
    else:
        context_text = "\n(No se encontraron documentos relevantes en el corpus del asistente.)\n"

    system_prompt = f"""{instructions}

---
DOCUMENTOS RECUPERADOS DEL CORPUS (SOLO estos son tus fuentes autorizadas):
{context_text}
---

REGLAS ESTRICTAS:
1. Responde EXCLUSIVAMENTE con información de los documentos anteriores.
2. Cita cada afirmación con superíndices numerados: <sup data-cite="N">N</sup> donde N corresponde al número del fragmento.
3. Si NO encuentras evidencia suficiente en los documentos, responde explícitamente que no puedes contestar con la información disponible. NO inventes.
4. Usa formato Markdown para la respuesta (negritas, listas, etc.).
5. Al final, lista las fuentes usadas."""

    messages = [{"role": "system", "content": system_prompt}]

    for msg in history[-10:]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({"role": "user", "content": user_message})
    return messages


def generate_response(
    assistant_id: str,
    instructions: str,
    temperature: float,
    history: list[dict],
    user_message: str,
) -> tuple[str, list[dict]]:
    context_chunks = retrieve_context(assistant_id, user_message)

    messages = build_prompt(instructions, context_chunks, history, user_message)

    client = get_chat_client()
    response = client.chat.completions.create(
        model=AZURE_CHAT_DEPLOYMENT,
        messages=messages,
        temperature=temperature,
        max_completion_tokens=2000,
    )

    answer = response.choices[0].message.content or ""

    citations = []
    for i, chunk in enumerate(context_chunks, 1):
        if f'data-cite="{i}"' in answer or f"[{i}]" in answer:
            citations.append({
                "n": i,
                "doc": chunk["doc_name"],
                "page": chunk["page"],
                "chunk": f"§{chunk['chunk_index']+1}",
                "excerpt": chunk["chunk_text"][:200] + ("..." if len(chunk["chunk_text"]) > 200 else ""),
            })

    if not citations and context_chunks:
        for i, chunk in enumerate(context_chunks[:3], 1):
            citations.append({
                "n": i,
                "doc": chunk["doc_name"],
                "page": chunk["page"],
                "chunk": f"§{chunk['chunk_index']+1}",
                "excerpt": chunk["chunk_text"][:200] + ("..." if len(chunk["chunk_text"]) > 200 else ""),
            })

    return answer, citations


def generate_response_stream(
    assistant_id: str,
    instructions: str,
    temperature: float,
    history: list[dict],
    user_message: str,
):
    context_chunks = retrieve_context(assistant_id, user_message)
    messages = build_prompt(instructions, context_chunks, history, user_message)

    client = get_chat_client()
    stream = client.chat.completions.create(
        model=AZURE_CHAT_DEPLOYMENT,
        messages=messages,
        temperature=temperature,
        max_completion_tokens=2000,
        stream=True,
    )

    full_answer = ""
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            token = chunk.choices[0].delta.content
            full_answer += token
            yield json.dumps({"type": "token", "content": token}) + "\n"

    citations = []
    for i, ctx in enumerate(context_chunks, 1):
        if f'data-cite="{i}"' in full_answer or f"[{i}]" in full_answer:
            citations.append({
                "n": i,
                "doc": ctx["doc_name"],
                "page": ctx["page"],
                "chunk": f"§{ctx['chunk_index']+1}",
                "excerpt": ctx["chunk_text"][:200] + ("..." if len(ctx["chunk_text"]) > 200 else ""),
            })

    if not citations and context_chunks:
        for i, ctx in enumerate(context_chunks[:3], 1):
            citations.append({
                "n": i,
                "doc": ctx["doc_name"],
                "page": ctx["page"],
                "chunk": f"§{ctx['chunk_index']+1}",
                "excerpt": ctx["chunk_text"][:200] + ("..." if len(ctx["chunk_text"]) > 200 else ""),
            })

    yield json.dumps({
        "type": "done",
        "content": full_answer,
        "citations": citations,
    }) + "\n"
