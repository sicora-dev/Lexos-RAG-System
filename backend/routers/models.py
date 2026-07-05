import httpx
from fastapi import APIRouter, HTTPException

from config import AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT

router = APIRouter()

# api-version=2022-12-01 es la que expone /openai/deployments en Azure OpenAI
DEPLOYMENTS_API_VERSION = "2022-12-01"


@router.get("/")
async def list_models():
    """Lista los deployments disponibles en Azure AI Foundry."""
    url = f"{AZURE_OPENAI_ENDPOINT.rstrip('/')}/openai/deployments?api-version={DEPLOYMENTS_API_VERSION}"
    headers = {"api-key": AZURE_OPENAI_API_KEY}

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(url, headers=headers)
            resp.raise_for_status()
            data = resp.json()
    except Exception as e:
        raise HTTPException(502, f"Error consultando Azure AI Foundry: {e}")

    deployments = []
    for d in data.get("data", []):
        status = d.get("status", "")
        if status != "succeeded":
            continue
        model_name = d.get("model", "")
        deployments.append({
            "id": d.get("id", ""),
            "model": model_name,
            "status": status,
            "type": _infer_type(model_name),
        })

    return deployments


def _infer_type(model_name: str) -> str:
    name = model_name.lower()
    if "embedding" in name:
        return "embedding"
    if "dall-e" in name or "tts" in name or "whisper" in name:
        return "other"
    return "chat"
