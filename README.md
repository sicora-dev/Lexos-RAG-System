# Lexos - Retrieval-Augmented Generation System

![Lexos Banner](./lexos_banner.jpg)

Lexos es un sistema de recuperación de información potenciada por IA (RAG) diseñado con una arquitectura robusta de microservicios. Permite ingestar grandes volúmenes de documentos, procesarlos a través de bases de datos vectoriales y generar respuestas precisas con LLMs evitando alucinaciones.

## 🏗️ Arquitectura de Microservicios

```mermaid
graph LR
    A[Frontend UI] -->|HTTP/REST| B(Backend API)
    B -->|Consultas Vectoriales| C[(Vector DB)]
    B -->|Contexto + Prompt| D{LLM}
    C -->|Similitud Semántica| B
    D -->|Respuesta Generada| B
    
    style A fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#fff
    style B fill:#1e293b,stroke:#10b981,stroke-width:2px,color:#fff
    style C fill:#0f172a,stroke:#8b5cf6,stroke-width:2px,color:#fff
    style D fill:#0f172a,stroke:#f59e0b,stroke-width:2px,color:#fff
```

## 🛠️ Tecnologías Core

* **Backend:** Orquestación de la lógica RAG, chunking de documentos, y conexión al modelo de Embeddings.
* **Frontend:** Interfaz conversacional para interactuar con el corpus de datos.
* **Vector Database:** Almacenamiento optimizado de embeddings de alta dimensionalidad.
* **Infraestructura:** Despliegue empaquetado y orquestado mediante `docker-compose`.

## 🚀 Despliegue Rápido

El sistema está diseñado para ser levantado de forma determinista y sin dolores de cabeza de dependencias locales.

```bash
# 1. Copiar credenciales
cp .env.example .env

# 2. Ejecutar el script de setup (inicialización de índices/DB)
./setup.sh

# 3. Levantar los microservicios
./start.sh
# (o directamente docker-compose up --build)
```
