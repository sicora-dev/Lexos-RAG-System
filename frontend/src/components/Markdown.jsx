import React from 'react'

function renderInline(text) {
  const parts = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|<sup data-cite="\d+">.*?<\/sup>|_[^_]+_)/g
  let lastIdx = 0, m, k = 0
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIdx) parts.push(<React.Fragment key={k++}>{text.slice(lastIdx, m.index)}</React.Fragment>)
    const tok = m[0]
    if (tok.startsWith('**')) parts.push(<strong key={k++}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('_')) parts.push(<em key={k++}>{tok.slice(1, -1)}</em>)
    else if (tok.startsWith('`')) parts.push(<code key={k++}>{tok.slice(1, -1)}</code>)
    else if (tok.startsWith('<sup')) {
      const idMatch = tok.match(/data-cite="(\d+)"/)
      const cid = Number(idMatch[1])
      parts.push(<sup key={k++} className="cite" data-cite={cid}>{cid}</sup>)
    }
    lastIdx = m.index + tok.length
  }
  if (lastIdx < text.length) parts.push(<React.Fragment key={k++}>{text.slice(lastIdx)}</React.Fragment>)
  return parts
}

export default function Markdown({ text, onCite }) {
  if (!text) return null
  const blocks = text.split(/\n\n+/)
  return (
    <div onClick={(e) => {
      if (e.target.classList.contains('cite')) {
        const n = Number(e.target.getAttribute('data-cite'))
        onCite?.(n)
      }
    }}>
      {blocks.map((blk, i) => {
        if (/^[-•]\s/m.test(blk) && blk.split('\n').every(l => !l.trim() || /^[-•]\s/.test(l))) {
          const items = blk.split('\n').filter(Boolean).map(l => l.replace(/^[-•]\s*/, ''))
          return <ul key={i}>{items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}</ul>
        }
        return <p key={i}>{renderInline(blk)}</p>
      })}
    </div>
  )
}
