import React, { useState, useRef, useEffect } from 'react'
import { Icon } from './Icons'

export default function Composer({ onSend, assistant, disabled }) {
  const [text, setText] = useState('')
  const [tools, setTools] = useState({ rag: true, cite: true, strict: true })
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current) return
    ref.current.style.height = 'auto'
    ref.current.style.height = Math.min(220, ref.current.scrollHeight) + 'px'
  }, [text])

  const submit = () => {
    if (!text.trim() || disabled) return
    onSend(text.trim())
    setText('')
  }

  return (
    <div className="composer">
      <div className="composer-inner">
        <div className="composer-box">
          <div className="composer-row">
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: 'var(--muted)' }}>→ a</span>
              <span style={{ color: 'var(--accent)' }}>#{assistant.handle}</span>
            </span>
            <span style={{ color: 'var(--rule)' }}>·</span>
            <button
              className={`composer-chip ${tools.rag ? 'on' : ''}`}
              onClick={() => setTools(t => ({ ...t, rag: !t.rag }))}
              title="Buscar en documentos del asistente"
            >
              <Icon.search /> RAG
            </button>
            <button
              className={`composer-chip ${tools.cite ? 'on' : ''}`}
              onClick={() => setTools(t => ({ ...t, cite: !t.cite }))}
              title="Mostrar citas numeradas"
            >
              [¹] citas
            </button>
            <button
              className={`composer-chip ${tools.strict ? 'on' : ''}`}
              onClick={() => setTools(t => ({ ...t, strict: !t.strict }))}
              title="No inventar — solo responder si hay evidencia"
            >
              ⚖ estricto
            </button>
            <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}>
              {tools.rag ? `${assistant.docs_count} docs` : 'sin RAG'}
            </span>
          </div>

          <textarea
            ref={ref}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Pregunta a #${assistant.handle}… (⏎ enviar · ⇧⏎ nueva línea)`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
            }}
            disabled={disabled}
          />

          <div className="composer-bottom">
            <span className="spacer" />
            <span className="hint">{text.length ? `${text.length} chars` : 'responderá con citas'}</span>
            <button className="btn primary sm" onClick={submit} disabled={!text.trim() || disabled}>
              <Icon.send /> enviar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
