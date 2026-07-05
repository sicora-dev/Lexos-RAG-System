import React, { useState, useEffect } from 'react'
import { Icon, Sigil } from './Icons'
import { api } from '../api'

const COLOR_POOL = [
  '#c2410c', '#4d7c0f', '#1d4ed8', '#7c2d12',
  '#9333ea', '#0f766e', '#be185d', '#334155',
]

export default function ConfigView({ assistant, onSave, onDelete, isNew }) {
  const [name, setName] = useState(assistant?.name || '')
  const [handle, setHandle] = useState(assistant?.handle || '')
  const [description, setDescription] = useState(assistant?.description || '')
  const [instructions, setInstructions] = useState(assistant?.instructions || '')
  const [color, setColor] = useState(assistant?.color || COLOR_POOL[0])
  const [initials, setInitials] = useState(assistant?.initials || '')
  const [model, setModel] = useState(assistant?.model || '')
  const [temperature, setTemperature] = useState(assistant?.temperature ?? 0.2)
  const [availableModels, setAvailableModels] = useState([])
  const [modelsLoading, setModelsLoading] = useState(true)

  useEffect(() => {
    api.listModels()
      .then(models => {
        setAvailableModels(models)
        // Si no hay modelo seleccionado, elegir el primer chat model
        if (!model) {
          const chatModel = models.find(m => m.type === 'chat')
          if (chatModel) setModel(chatModel.id)
        }
      })
      .catch(err => console.error('Error cargando modelos:', err))
      .finally(() => setModelsLoading(false))
  }, [])

  const save = () => {
    onSave({
      ...(assistant || {}),
      name,
      handle,
      description,
      instructions,
      color,
      initials: initials || name.slice(0, 2).toUpperCase(),
      model,
      temperature,
    })
  }

  return (
    <div className="config">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 2 }}>
        <span className="mono" style={{
          fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
          color: 'var(--muted)',
        }}>
          {isNew ? '~/nuevo-asistente' : `~/${assistant?.handle || ''}/configuración`}
        </span>
      </div>
      <h2>
        {isNew ? 'Crear asistente.' : <>Editar <span style={{ color: 'var(--accent)' }}>#{assistant?.handle}</span>.</>}
      </h2>
      <div className="sublead">
        <span>5 campos · 2 min</span>
        <span className="sep">·</span>
        <span>las instrucciones son el <b style={{ color: 'var(--fg)' }}>alma</b> del asistente</span>
      </div>

      <div className="field">
        <div className="lab">Nombre
          <span className="hint">Título legible. Visible en el selector.</span>
        </div>
        <div className="val">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="p. ej. Fiscal & Tributario" />
        </div>
      </div>

      <div className="field">
        <div className="lab">Handle
          <span className="hint">El prefijo #canal. Minúsculas, sin espacios.</span>
        </div>
        <div className="val">
          <div className="row">
            <span style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>#</span>
            <input
              value={handle}
              onChange={e => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="fiscal"
              style={{ flex: 1 }}
            />
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Descripción
          <span className="hint">Opcional. Una línea, para contexto rápido.</span>
        </div>
        <div className="val">
          <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Consultas sobre…" />
        </div>
      </div>

      <div className="field">
        <div className="lab">Identidad
          <span className="hint">Color + iniciales para el sigilo.</span>
        </div>
        <div className="val">
          <div className="row" style={{ gap: 18, alignItems: 'flex-start' }}>
            <Sigil initials={initials || name.slice(0, 2).toUpperCase() || '??'} color={color} size={44} />
            <div style={{ flex: 1 }}>
              <div className="swatch-row">
                {COLOR_POOL.map(c => (
                  <div
                    key={c}
                    className={`swatch ${c === color ? 'on' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
              <input
                value={initials}
                onChange={e => setInitials(e.target.value.toUpperCase().slice(0, 3))}
                placeholder="F&T"
                style={{ marginTop: 10, width: 120 }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Instrucciones
          <span className="hint">System prompt. Rol, tono, reglas. Lo más importante.</span>
        </div>
        <div className="val">
          <textarea
            value={instructions}
            onChange={e => setInstructions(e.target.value)}
            placeholder="Actúa como…"
            rows={8}
          />
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            marginTop: 6, fontSize: 10, color: 'var(--muted)',
            fontFamily: 'var(--font-mono)',
          }}>
            <span>{instructions.length} caracteres · ≈ {Math.ceil(instructions.length / 4)} tokens</span>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="lab">Modelo + temperatura
          <span className="hint">Avanzado. El valor por defecto es prudente.</span>
        </div>
        <div className="val">
          <div className="row">
            <select value={model} onChange={e => setModel(e.target.value)} style={{ flex: 2 }} disabled={modelsLoading}>
              {modelsLoading && <option value="">Cargando modelos…</option>}
              {availableModels.filter(m => m.type === 'chat').map(m => (
                <option key={m.id} value={m.id}>
                  {m.id} ({m.model})
                </option>
              ))}
              {!modelsLoading && availableModels.filter(m => m.type === 'chat').length === 0 && (
                <option value="">Sin modelos de chat disponibles</option>
              )}
            </select>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="range" min="0" max="1" step="0.05"
                value={temperature}
                onChange={e => setTemperature(parseFloat(e.target.value))}
                style={{ flex: 1 }}
              />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)', minWidth: 32 }}>
                {temperature.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div style={{
        display: 'flex', gap: 8, marginTop: 20,
        justifyContent: 'space-between',
      }}>
        {!isNew && onDelete ? (
          <button className="btn danger" onClick={onDelete}>
            <Icon.trash /> eliminar asistente
          </button>
        ) : <span />}
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn primary" onClick={save}>
            <Icon.check /> {isNew ? 'crear' : 'guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  )
}
