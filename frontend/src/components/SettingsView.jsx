import React from 'react'

export default function SettingsView({ tweakState, setTweakState }) {
  return (
    <div className="config" style={{ maxWidth: 780 }}>
      <div className="mono" style={{
        fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
        color: 'var(--muted)', marginBottom: 2,
      }}>~/settings</div>
      <h2>Ajustes.</h2>
      <div className="sublead">
        <span>cuenta · apariencia · integraciones</span>
      </div>

      <div className="field">
        <div className="lab">Embeddings
          <span className="hint">Modelo usado para vectorizar documentos.</span>
        </div>
        <div className="val">
          <div style={{
            border: '1px solid var(--rule)',
            padding: 12, fontFamily: 'var(--font-mono)', fontSize: 11.5,
            background: 'var(--bg)', borderRadius: 2, lineHeight: 1.65,
          }}>
            <span style={{ color: 'var(--accent)' }}>Azure OpenAI</span> · text-embedding-3-small<br />
            <span style={{ color: 'var(--muted)' }}>Dimensión: 1536 · Proveedor: Azure AI Foundry</span>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Aislamiento
          <span className="hint">Cómo se separan los corpus de cada asistente.</span>
        </div>
        <div className="val">
          <div style={{
            border: '1px solid var(--rule)',
            padding: 12, fontFamily: 'var(--font-mono)', fontSize: 11.5,
            background: 'var(--bg)', borderRadius: 2, lineHeight: 1.65,
          }}>
            <span style={{ color: 'var(--accent)' }}>collection</span> por asistente en Qdrant<br />
            <span style={{ color: 'var(--muted)' }}>// una colección Qdrant por assistant_id</span><br />
            retrieval filter: <span style={{ color: 'var(--ok)' }}>collection = "assistant_$id"</span><br />
            cross-channel query: <span style={{ color: 'var(--danger)' }}>denied</span>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Apariencia
          <span className="hint">Tema y paleta de la interfaz.</span>
        </div>
        <div className="val">
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>TEMA</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {['light', 'dark'].map(t => (
                  <button
                    key={t}
                    className={`pill ${tweakState.theme === t ? 'on' : ''}`}
                    onClick={() => setTweakState(s => ({ ...s, theme: t }))}
                  >{t === 'light' ? 'claro' : 'oscuro'}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4 }}>PALETA</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { k: 'warm', c: '#c2410c', label: 'tierra' },
                  { k: 'mono', c: '#111', label: 'mono' },
                  { k: 'cyan', c: '#0d7b74', label: 'cian' },
                ].map(p => (
                  <button
                    key={p.k}
                    className={`pill ${tweakState.palette === p.k ? 'on' : ''}`}
                    onClick={() => setTweakState(s => ({ ...s, palette: p.k }))}
                    style={{ display: 'flex', alignItems: 'center', gap: 5 }}
                  >
                    <span style={{ width: 10, height: 10, background: p.c, display: 'inline-block', borderRadius: 2 }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Stack
          <span className="hint">Tecnologías del backend.</span>
        </div>
        <div className="val">
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 11.5,
            display: 'grid', gap: 6,
          }}>
            {[
              { k: 'LLM', v: 'Azure OpenAI (AI Foundry)', ok: true },
              { k: 'Embeddings', v: 'text-embedding-3-small', ok: true },
              { k: 'Vector Store', v: 'Qdrant (local)', ok: true },
              { k: 'Database', v: 'SQLite + SQLAlchemy', ok: true },
              { k: 'Backend', v: 'FastAPI + Swagger UI', ok: true },
            ].map(r => (
              <div key={r.k} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '6px 10px', border: '1px solid var(--rule)', borderRadius: 2,
              }}>
                <span style={{ color: r.ok ? 'var(--ok)' : 'var(--muted)' }}>{r.ok ? '●' : '○'}</span>
                <span style={{ color: 'var(--muted)', width: 120 }}>{r.k}</span>
                <span style={{ flex: 1, color: 'var(--fg)' }}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
