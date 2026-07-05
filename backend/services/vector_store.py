import threading

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams

from config import EMBEDDING_DIMENSION, QDRANT_HOST, QDRANT_PATH, QDRANT_PORT

_client = None
_qdrant_lock = threading.RLock()


def get_qdrant() -> QdrantClient:
    global _client
    if _client is None:
        with _qdrant_lock:
            if _client is None:
                if QDRANT_HOST:
                    # Modo servidor (Docker / remoto)
                    _client = QdrantClient(host=QDRANT_HOST, port=QDRANT_PORT)
                else:
                    # Modo local (archivo en disco)
                    _client = QdrantClient(
                        path=QDRANT_PATH,
                        force_disable_check_same_thread=True,
                    )
    return _client


def collection_name(assistant_id: str) -> str:
    return f"assistant_{assistant_id}"


def ensure_collection(assistant_id: str):
    with _qdrant_lock:
        client = get_qdrant()
        name = collection_name(assistant_id)
        existing = [c.name for c in client.get_collections().collections]
        if name not in existing:
            client.create_collection(
                collection_name=name,
                vectors_config=VectorParams(
                    size=EMBEDDING_DIMENSION,
                    distance=Distance.COSINE,
                ),
            )


def delete_collection(assistant_id: str):
    with _qdrant_lock:
        client = get_qdrant()
        name = collection_name(assistant_id)
        existing = [c.name for c in client.get_collections().collections]
        if name in existing:
            client.delete_collection(name)


def upsert_chunks(
    assistant_id: str,
    doc_id: str,
    doc_name: str,
    chunks: list[str],
    embeddings: list[list[float]],
):
    ensure_collection(assistant_id)
    with _qdrant_lock:
        client = get_qdrant()
        name = collection_name(assistant_id)

        points = []
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            point_id = abs(hash(f"{doc_id}_{i}")) % (2**63)
            points.append(
                PointStruct(
                    id=point_id,
                    vector=embedding,
                    payload={
                        "doc_id": doc_id,
                        "doc_name": doc_name,
                        "chunk_index": i,
                        "chunk_text": chunk,
                        "page_estimate": max(1, (i * 512) // 3000 + 1),
                    },
                )
            )

        batch_size = 100
        for i in range(0, len(points), batch_size):
            client.upsert(collection_name=name, points=points[i : i + batch_size])


def delete_doc_vectors(assistant_id: str, doc_id: str):
    with _qdrant_lock:
        client = get_qdrant()
        name = collection_name(assistant_id)
        existing = [c.name for c in client.get_collections().collections]
        if name not in existing:
            return
        from qdrant_client.models import FieldCondition, Filter, MatchValue

        client.delete(
            collection_name=name,
            points_selector=Filter(
                must=[FieldCondition(key="doc_id", match=MatchValue(value=doc_id))]
            ),
        )


def search(assistant_id: str, query_embedding: list[float], top_k: int = 6) -> list[dict]:
    with _qdrant_lock:
        client = get_qdrant()
        name = collection_name(assistant_id)
        existing = [c.name for c in client.get_collections().collections]
        if name not in existing:
            return []

        results = client.query_points(
            collection_name=name,
            query=query_embedding,
            limit=top_k,
        )

        return [
            {
                "doc_id": hit.payload["doc_id"],
                "doc_name": hit.payload["doc_name"],
                "chunk_index": hit.payload["chunk_index"],
                "chunk_text": hit.payload["chunk_text"],
                "page": hit.payload.get("page_estimate", 1),
                "score": hit.score,
            }
            for hit in results.points
        ]
