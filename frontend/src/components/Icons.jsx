import React from 'react'

export const Icon = {
  plus: (p) => <svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M7 2v10M2 7h10"/></svg>,
  search: (p) => <svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><circle cx="6" cy="6" r="4"/><path d="M9 9l3 3"/></svg>,
  send: (p) => <svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" {...p}><path d="M2 7l10-5-4 11-2-5-4-1z"/></svg>,
  upload: (p) => <svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M7 10V2m0 0L3.5 5.5M7 2l3.5 3.5M2 12h10"/></svg>,
  trash: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M2.5 4h9m-7 0V2.5h4V4m-4 0v8h4V4M6 6v4M8 6v4"/></svg>,
  edit: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M9 2l3 3-7 7H2V9l7-7z"/></svg>,
  sliders: (p) => <svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M2 4h6M10 4h2M2 10h2M6 10h6"/><circle cx="9" cy="4" r="1.2"/><circle cx="4" cy="10" r="1.2"/></svg>,
  copy: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><rect x="4" y="4" width="8" height="8"/><path d="M2 10V2h8"/></svg>,
  refresh: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M12 7a5 5 0 11-1.5-3.5L12 5M12 2v3H9"/></svg>,
  thumb: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.2" {...p}><path d="M4 6v7H2V6h2zm0 0l3-4.5a1 1 0 011.8.8L8 5h3.2a1 1 0 011 1.2l-1 5.2a1 1 0 01-1 .8H4"/></svg>,
  x: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" {...p}><path d="M3 3l8 8M11 3l-8 8"/></svg>,
  check: (p) => <svg viewBox="0 0 14 14" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" {...p}><path d="M3 7l3 3 5-6"/></svg>,
}

export function Sigil({ initials, color, size = 34 }) {
  return (
    <span
      className="sigil"
      style={{
        width: size, height: size,
        background: color,
        fontSize: size <= 22 ? 9 : size <= 28 ? 10 : 11,
      }}
    >{initials}</span>
  )
}
