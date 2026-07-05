import React, { useRef, useState } from 'react'
import { Icon } from './Icons'

export default function DocsView({ assistant, docs, onUpload, onDelete, onRefreshDoc }) {
  const fileRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const totalChunks = docs.reduce((a, d) => a + (d.chunks || 0), 0)
  const totalPages = docs.reduce((a, d) => a + (d.pages || 0), 0)
  const extOf = (name) => name.split('.').pop().toLowerCase()

  const handleFiles = async (files) => {
    for (const f of Array.from(files)) {
      await onUpload(f)
    }
  }

  return (
    <div className="docs">
      <div className="docs-head">
        <div className="intro">
          <em>corpus · #{assistant.handle}</em><br />
          Estos son los únicos documentos a los que <b>{assistant.name}</b> puede acudir para responder. Los asistentes nunca comparten fuentes entre sí.
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 18,
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--muted)',
          textAlign: 'right',
        }}>
          <div><div style={{ fontSize: 22, color: 'var(--fg)', fontFamily: 'var(--font-serif)', letterSpacing: '-0.02em' }}>{docs.length}</div>documentos</div>
          <div><div style={{ fontSize: 22, color: 'var(--fg)', fontFamily: 'var(--font-serif)', letterSpacing: '-0.02em' }}>{totalPages.toLocaleString()}</div>páginas</div>
          <div><div style={{ fontSize: 22, color: 'var(--accent)', fontFamily: 'var(--font-serif)', letterSpacing: '-0.02em' }}>{totalChunks.toLocaleString()}</div>chunks indexados</div>
        </div>
      </div>

      <div
        className={`dropzone ${dragging ? 'over' : ''}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files) }}
      >
        <div style={{ marginBottom: 6, fontSize: 14 }}>⤓</div>
        Arrastra aquí o <b>pulsa para subir</b> · PDF · DOCX · PPTX · TXT · MD<br />
        <span style={{ opacity: 0.7 }}>Se chunkean en ~512 tokens (overlap 64) y se embeddean en <span style={{ color: 'var(--accent)' }}>namespace: ast_{assistant.id}</span></span>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.pptx,.txt,.md"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <div className="doc-table">
        <div className="dt-head">
          <span />
          <span>nombre</span>
          <span>tamaño</span>
          <span>pág</span>
          <span>chunks</span>
          <span>estado</span>
          <span />
        </div>
        {docs.map(d => (
          <div key={d.id} className="dt-row">
            <div className={`ico ${extOf(d.name)}`}>{extOf(d.name).slice(0, 3).toUpperCase()}</div>
            <div className="name">{d.name}</div>
            <div className="dim">{d.size}</div>
            <div className="dim">{d.pages}</div>
            <div className="dim">{d.chunks}</div>
            <div className={`st ${d.status}`}>
              {d.status === 'indexed' ? (
                <><Icon.check style={{ color: 'var(--ok)' }} /> indexado</>
              ) : d.status.startsWith('error') ? (
                <span style={{ color: 'var(--danger)' }}>error</span>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <span style={{ color: 'var(--warn)' }}>◐</span> {d.progress}%
                  </div>
                  <div className="bar"><span style={{ width: `${d.progress}%` }} /></div>
                </div>
              )}
            </div>
            <button
              className="btn ghost sm"
              onClick={() => onDelete(d.id)}
              style={{ padding: '3px 5px' }}
            ><Icon.trash /></button>
          </div>
        ))}
        {docs.length === 0 && (
          <div style={{
            padding: '30px 10px', textAlign: 'center',
            color: 'var(--muted)', fontSize: 12, fontFamily: 'var(--font-mono)',
          }}>
            Sin documentos. Sube archivos para alimentar el corpus de este asistente.
          </div>
        )}
      </div>

      <div style={{
        marginTop: 24, padding: '16px 18px',
        border: '1px solid var(--rule)',
        background: 'var(--panel)',
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)',
        lineHeight: 1.6,
      }}>
        <div style={{ letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', fontSize: 10, marginBottom: 6 }}>
          nota de aislamiento
        </div>
        Cada asistente opera sobre un <span style={{ color: 'var(--accent)' }}>namespace</span> independiente en el vector store (Qdrant). El retrieval filtra <span style={{ color: 'var(--fg)' }}>collection = "assistant_{assistant.id}"</span> antes de la búsqueda por similitud. <b style={{ color: 'var(--fg)' }}>No existe ruta de datos</b> por la que un documento de otro canal pueda contaminar esta respuesta.
      </div>
    </div>
  )
}
