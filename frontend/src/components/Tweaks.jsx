import React from 'react'
import { Icon } from './Icons'

export default function Tweaks({ state, setState, onClose }) {
  const row = (label, children) => (
    <div className="tweak-row">
      <span className="lab">{label}</span>
      <div className="ctl">{children}</div>
    </div>
  )
  const pill = (v, cur, setter, label) => (
    <button
      className={`pill ${v === cur ? 'on' : ''}`}
      onClick={() => setter(v)}
    >{label ?? v}</button>
  )

  return (
    <div className="tweaks-wrap">
      <div className="tweaks-head">
        <span><Icon.sliders /></span>
        <span>tweaks — <b>léxos</b></span>
        <button className="close" onClick={onClose}><Icon.x /></button>
      </div>
      <div className="tweaks-body">
        {row('tema', (
          <>
            {pill('light', state.theme, (v) => setState(s => ({ ...s, theme: v })), 'claro')}
            {pill('dark', state.theme, (v) => setState(s => ({ ...s, theme: v })), 'oscuro')}
          </>
        ))}
        {row('paleta', (
          <div className="tweak-pal">
            {[
              { k: 'warm', c: '#c2410c' },
              { k: 'mono', c: '#111' },
              { k: 'cyan', c: '#0d7b74' },
            ].map(p => (
              <div
                key={p.k}
                className={`pal ${state.palette === p.k ? 'on' : ''}`}
                style={{ background: p.c }}
                onClick={() => setState(s => ({ ...s, palette: p.k }))}
                title={p.k}
              />
            ))}
          </div>
        ))}
        {row('tipo', (
          <>
            {pill('mono', state.typography, (v) => setState(s => ({ ...s, typography: v })))}
            {pill('mixed', state.typography, (v) => setState(s => ({ ...s, typography: v })), 'mix')}
            {pill('serif', state.typography, (v) => setState(s => ({ ...s, typography: v })))}
          </>
        ))}
        {row('densidad', (
          <>
            {pill(0.88, state.density, (v) => setState(s => ({ ...s, density: v })), 'compact')}
            {pill(1.0, state.density, (v) => setState(s => ({ ...s, density: v })), 'normal')}
            {pill(1.12, state.density, (v) => setState(s => ({ ...s, density: v })), 'cómodo')}
          </>
        ))}
        {row('citas', (
          <>
            {pill('footnote', state.citationStyle, (v) => setState(s => ({ ...s, citationStyle: v })), 'nota')}
            {pill('inline', state.citationStyle, (v) => setState(s => ({ ...s, citationStyle: v })), 'inline')}
            {pill('rail', state.citationStyle, (v) => setState(s => ({ ...s, citationStyle: v })), 'panel')}
          </>
        ))}
        {row('chat', (
          <>
            {pill('centered', state.chatLayout, (v) => setState(s => ({ ...s, chatLayout: v })), 'centrado')}
            {pill('split', state.chatLayout, (v) => setState(s => ({ ...s, chatLayout: v })), 'dividido')}
          </>
        ))}
      </div>
    </div>
  )
}
