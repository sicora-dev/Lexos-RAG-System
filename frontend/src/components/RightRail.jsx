import React from 'react'

export default function RightRail({ messages, assistant }) {
  const last = [...messages].reverse().find(m => m.role === 'assistant' && m.citations)
  let cites = []
  if (last) {
    cites = typeof last.citations === 'string' ? JSON.parse(last.citations || '[]') : (last.citations || [])
  }

  return (
    <aside className="rightrail">
      <div className="rr-head">
        <span>Panel de fuentes</span>
        <span style={{ color: 'var(--fg)', letterSpacing: 0, textTransform: 'none', fontSize: 10.5 }}>
          <b>{cites.length}</b> activas
        </span>
        <span style={{ marginLeft: 'auto', color: 'var(--muted)', fontSize: 9.5 }}>últ. respuesta</span>
      </div>
      <div className="rr-body">
        {cites.map(c => (
          <div key={c.n} className="rr-card">
            <div className="rr-top">
              <span className="rr-n">{c.n}</span>
              <span className="rr-doc">{c.doc}</span>
              <span style={{ marginLeft: 'auto' }}>p. {c.page}</span>
            </div>
            <div className="rr-ex">"{c.excerpt}"</div>
            <div className="rr-meta">
              <span>{c.chunk}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--accent)' }}>abrir →</span>
            </div>
          </div>
        ))}

        {cites.length === 0 && (
          <div style={{
            padding: '20px 12px', textAlign: 'center',
            color: 'var(--muted)', fontSize: 11, fontFamily: 'var(--font-mono)',
          }}>
            Las fuentes aparecerán aquí cuando el asistente responda.
          </div>
        )}

        <div style={{
          marginTop: 14, padding: '10px 12px',
          borderTop: '1px dashed var(--rule)',
          fontFamily: 'var(--font-mono)', fontSize: 10,
          color: 'var(--muted)', lineHeight: 1.55,
        }}>
          <div style={{ letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 6 }}>
            retrieval trace
          </div>
          <div>query → Azure OpenAI embeddings</div>
          <div>namespace: <span style={{ color: 'var(--accent)' }}>assistant_{assistant.id}</span></div>
          <div>vector store: Qdrant (local)</div>
          <div>top_k=6 · cosine similarity</div>
        </div>
      </div>
    </aside>
  )
}
