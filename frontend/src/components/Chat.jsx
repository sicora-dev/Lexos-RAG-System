import { useRef, useEffect, useState, Fragment } from 'react'
import { Icon } from './Icons'
import Markdown from './Markdown'
import Composer from './Composer'

export default function Chat({ assistant, messages, onSend, loading, conversations, activeConvId, onNewConv, onSelectConv, citationStyle, activeCite, setActiveCite, onRegenerate }) {
  const scrollRef = useRef(null)
  const [branchIdx, setBranchIdx] = useState({})

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, loading, branchIdx])

  const groupedList = []
  const groupMap = new Map()

  for (let i = 0; i < messages.length; i++) {
    const m = messages[i]
    if (m.role === 'user') {
      const key = m.content.trim()
      if (groupMap.has(key)) {
        // Already exists, just consider it part of the same conversational node
      } else {
        const newGroup = { userMsg: m, assistantMsgs: [] }
        groupedList.push(newGroup)
        groupMap.set(key, newGroup)
      }
    } else if (m.role === 'assistant') {
      let lastUserKey = null
      for (let j = i - 1; j >= 0; j--) {
        if (messages[j].role === 'user') {
          lastUserKey = messages[j].content.trim()
          break
        }
      }
      if (lastUserKey && groupMap.has(lastUserKey)) {
        groupMap.get(lastUserKey).assistantMsgs.push({ m, originalIdx: i })
      } else {
        // Orphan assistant message
        groupedList.push({ userMsg: null, assistantMsgs: [{ m, originalIdx: i }] })
      }
    }
  }

  return (
    <div className="chat">
      <div className="chat-scroll" ref={scrollRef}>
        <div className="chat-inner">
          {messages.length === 0 && !loading && (
            <div className="welcome">
              <div className="welcome-card">
                <h1>#{assistant.handle}</h1>
                <div className="lead">{assistant.description || 'Empieza una conversación con este asistente'}</div>
                <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                  {assistant.docs_count} documentos indexados · namespace aislado
                </p>
              </div>
            </div>
          )}

          {messages.length > 0 && (
            <div className="chat-sep">
              {new Date().toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
          )}

          {groupedList.map((g, idx) => {
            const hasUser = g.userMsg !== null
            const aMsgs = g.assistantMsgs
            const currentAIdx = branchIdx[g.userMsg?.id || idx] ?? (aMsgs.length > 0 ? aMsgs.length - 1 : 0)
            const activeAMsg = aMsgs[currentAIdx]
            
            return (
              <Fragment key={g.userMsg?.id || idx}>
                {hasUser && (
                  <Message
                    m={g.userMsg}
                    assistant={assistant}
                  />
                )}
                {activeAMsg && (
                  <Message
                    m={activeAMsg.m}
                    assistant={assistant}
                    showFootnote={citationStyle === 'footnote'}
                    onCite={(n) => setActiveCite?.({ msgIdx: activeAMsg.originalIdx, n })}
                    active={activeCite?.msgIdx === activeAMsg.originalIdx ? activeCite.n : null}
                    onRegenerate={() => onRegenerate(activeAMsg.m)}
                    versions={aMsgs.length}
                    currentVersion={currentAIdx}
                    onVersionChange={(v) => setBranchIdx(prev => ({ ...prev, [g.userMsg?.id || idx]: v }))}
                  />
                )}
              </Fragment>
            )
          })}

          {loading && (
            <div className="msg assistant">
              <div className="av" style={{ background: assistant.color }}>{assistant.initials}</div>
              <div className="body">
                <div className="head">
                  <span className="who assistant">#{assistant.handle}</span>
                  <span className="time">…</span>
                </div>
                <div className="content">
                  <p style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>Consultando corpus…</p>
                </div>
              </div>
            </div>
          )}

          <div style={{ height: 20 }} />
        </div>
      </div>

      <Composer
        assistant={assistant}
        onSend={onSend}
        disabled={loading}
      />
    </div>
  )
}

function Message({ m, assistant, showFootnote, onCite, active, onRegenerate, versions = 1, currentVersion = 0, onVersionChange }) {
  const [copied, setCopied] = useState(false)
  const citations = typeof m.citations === 'string' ? JSON.parse(m.citations || '[]') : (m.citations || [])
  const time = m.created_at
    ? new Date(m.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className={`msg ${m.role}`}>
      <div
        className="av"
        style={m.role === 'assistant' ? { background: assistant.color } : undefined}
      >
        {m.role === 'user' ? 'U' : assistant.initials}
      </div>
      <div className="body">
        <div className="head">
          <span className={`who ${m.role === 'assistant' ? 'assistant' : ''}`}>
            {m.role === 'user' ? 'usuario' : `#${assistant.handle}`}
          </span>
          <span className="time">{time}</span>
          {m.role === 'assistant' && citations.length > 0 && (
            <>
              <span style={{ color: 'var(--rule)' }}>·</span>
              <span style={{ fontSize: 10, color: 'var(--muted)' }}>
                <span style={{ color: 'var(--ok)' }}>●</span> {citations.length} fuentes
              </span>
            </>
          )}
          {versions > 1 && (
            <>
              <span style={{ color: 'var(--rule)' }}>·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--muted)', userSelect: 'none', fontFamily: 'var(--font-mono)' }}>
                <span onClick={() => currentVersion > 0 && onVersionChange(currentVersion - 1)} style={{ cursor: currentVersion > 0 ? 'pointer' : 'default', opacity: currentVersion > 0 ? 1 : 0.3 }}>&lt;</span>
                {currentVersion + 1}/{versions}
                <span onClick={() => currentVersion < versions - 1 && onVersionChange(currentVersion + 1)} style={{ cursor: currentVersion < versions - 1 ? 'pointer' : 'default', opacity: currentVersion < versions - 1 ? 1 : 0.3 }}>&gt;</span>
              </span>
            </>
          )}
        </div>
        <div className="content">
          <Markdown text={m.content} onCite={onCite} />
        </div>

        {m.role === 'assistant' && citations.length > 0 && showFootnote && (
          <div className="sources">
            <div className="sources-head">
              <span>Fuentes</span>
              <span className="count">{citations.length}</span>
              <span className="spacer" />
            </div>
            {citations.map(c => (
              <div key={c.n} className="source-row" data-active={active === c.n}>
                <div className="n">{c.n}</div>
                <div className="excerpt">"{c.excerpt}"</div>
                <div className="doc">
                  <div className="name">{c.doc}</div>
                  <div>p. {c.page} · {c.chunk}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {m.role === 'assistant' && (
          <div className="msg-actions">
            <button 
              className="msg-action" 
              onClick={() => {
                navigator.clipboard.writeText(m.content)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              }}
            >
              {copied ? <Icon.check /> : <Icon.copy />} {copied ? 'copiado' : 'copiar'}
            </button>
            <button className="msg-action" onClick={onRegenerate}><Icon.refresh /> regenerar</button>
          </div>
        )}
      </div>
    </div>
  )
}
