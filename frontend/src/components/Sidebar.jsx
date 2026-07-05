import React, { useState } from 'react'
import { Icon } from './Icons'

export default function Sidebar({ assistants, activeId, onSelect, onNewAssistant, view, setView }) {
  const [query, setQuery] = useState('')
  const filtered = assistants.filter(a =>
    !query || a.name.toLowerCase().includes(query.toLowerCase()) || a.handle.includes(query.toLowerCase())
  )

  return (
    <aside className="sidebar">
      <div className="sb-logo">
        <span className="mark">Léxos<span className="dot">.</span></span>
        <span className="ver mono">v1.0 · asistentes</span>
      </div>

      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--rule)' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '5px 8px',
          border: '1px solid var(--rule)',
          background: 'var(--bg)',
          borderRadius: 2,
        }}>
          <Icon.search style={{ color: 'var(--muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="buscar canal…"
            style={{
              border: 0, background: 'transparent', outline: 'none',
              fontFamily: 'var(--font-mono)', fontSize: 11.5,
              color: 'var(--fg)', flex: 1, minWidth: 0,
            }}
          />
          <span className="kbd">⌘K</span>
        </div>
      </div>

      <div className="sb-section">
        <span className="sb-section-title">Asistentes · {assistants.length}</span>
        <button className="sb-new" title="Nuevo asistente" onClick={onNewAssistant}>+</button>
      </div>

      <div className="sb-list">
        {filtered.map(a => (
          <div
            key={a.id}
            className={`sb-channel ${a.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(a.id)}
          >
            <span className="hash">#</span>
            <span className="name">{a.handle}</span>
            <span className="badge">{a.docs_count}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{
            padding: '20px 10px', textAlign: 'center',
            color: 'var(--muted)', fontSize: 11, fontFamily: 'var(--font-mono)',
          }}>
            sin resultados
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid var(--rule)', padding: '6px' }}>
        <div
          className={`sb-channel ${view === 'settings' ? 'active' : ''}`}
          onClick={() => setView('settings')}
          style={{ gridTemplateColumns: '18px 1fr' }}
        >
          <span className="hash" style={{ fontSize: 11 }}>~</span>
          <span className="name">settings</span>
        </div>
      </div>

      <div className="sb-footer">
        <div className="avatar">U</div>
        <div>
          <div className="who">usuario</div>
          <div style={{ fontSize: 10 }}>Léxos · RAG</div>
        </div>
      </div>
    </aside>
  )
}
