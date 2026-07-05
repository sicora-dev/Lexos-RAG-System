import React, { useState, useEffect, useCallback } from 'react'
import { api } from './api'
import { Icon, Sigil } from './components/Icons'
import Sidebar from './components/Sidebar'
import Chat from './components/Chat'
import DocsView from './components/DocsView'
import ConfigView from './components/ConfigView'
import SettingsView from './components/SettingsView'
import RightRail from './components/RightRail'
import Tweaks from './components/Tweaks'

const DEFAULT_TWEAKS = {
  theme: 'light',
  palette: 'warm',
  typography: 'mixed',
  density: 1.0,
  citationStyle: 'footnote',
  chatLayout: 'centered',
}

export default function App() {
  const [assistants, setAssistants] = useState([])
  const [activeId, setActiveId] = useState(() => {
    try { return localStorage.getItem('lexos_active') || '' } catch { return '' }
  })
  const [view, setView] = useState('chat')
  const [messages, setMessages] = useState([])
  const [docs, setDocs] = useState([])
  const [conversations, setConversations] = useState([])
  const [activeConvId, setActiveConvId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tweakState, setTweakState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lexos_tweaks') || 'null')
      return { ...DEFAULT_TWEAKS, ...(saved || {}) }
    } catch { return DEFAULT_TWEAKS }
  })
  const [tweaksOpen, setTweaksOpen] = useState(false)
  const [activeCite, setActiveCite] = useState(null)

  const activeAssistant = assistants.find(a => a.id === activeId) || assistants[0]

  // Load assistants on mount
  useEffect(() => {
    api.listAssistants().then(data => {
      setAssistants(data)
      if (!activeId && data.length > 0) {
        setActiveId(data[0].id)
      }
    }).catch(console.error)
  }, [])

  // Persist active
  useEffect(() => {
    try { localStorage.setItem('lexos_active', activeId) } catch {}
  }, [activeId])

  // Persist tweaks
  useEffect(() => {
    try { localStorage.setItem('lexos_tweaks', JSON.stringify(tweakState)) } catch {}
  }, [tweakState])

  // Apply tweaks to <html>
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = tweakState.theme
    root.dataset.palette = tweakState.palette
    root.dataset.typography = tweakState.typography
    root.style.setProperty('--d', String(tweakState.density))
  }, [tweakState])

  // Load docs + conversations when assistant changes
  useEffect(() => {
    if (!activeId) return
    api.listDocuments(activeId).then(setDocs).catch(() => setDocs([]))
    api.listConversations(activeId).then(data => {
      setConversations(data)
      if (data.length > 0) {
        setActiveConvId(data[0].id)
        api.listMessages(activeId, data[0].id).then(setMessages).catch(() => setMessages([]))
      } else {
        setActiveConvId(null)
        setMessages([])
      }
    }).catch(() => {
      setConversations([])
      setActiveConvId(null)
      setMessages([])
    })
  }, [activeId])

  // Polling for doc status updates
  useEffect(() => {
    if (!activeId) return
    const processing = docs.some(d => d.status === 'processing')
    if (!processing) return
    const interval = setInterval(() => {
      api.listDocuments(activeId).then(setDocs).catch(() => {})
    }, 3000)
    return () => clearInterval(interval)
  }, [activeId, docs])

  const refreshAssistants = useCallback(() => {
    api.listAssistants().then(setAssistants).catch(console.error)
  }, [])

  const handleSelectAssistant = (id) => {
    setActiveId(id)
    setView('chat')
    setActiveCite(null)
  }

  const handleNewAssistant = () => {
    setView('new')
  }

  const handleSaveAssistant = async (data) => {
    try {
      if (data.id) {
        await api.updateAssistant(data.id, data)
      } else {
        const created = await api.createAssistant(data)
        setActiveId(created.id)
      }
      refreshAssistants()
      setView('chat')
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleDeleteAssistant = async () => {
    if (!activeId) return
    if (!confirm('¿Eliminar este asistente y todos sus datos?')) return
    try {
      await api.deleteAssistant(activeId)
      refreshAssistants()
      setActiveId('')
      setView('chat')
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleUploadDoc = async (file) => {
    if (!activeId) return
    try {
      await api.uploadDocument(activeId, file)
      api.listDocuments(activeId).then(setDocs)
      refreshAssistants()
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleDeleteDoc = async (docId) => {
    if (!activeId) return
    try {
      await api.deleteDocument(activeId, docId)
      setDocs(ds => ds.filter(d => d.id !== docId))
      refreshAssistants()
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  const handleSendMessage = async (text) => {
    if (!activeId || loading) return
    setLoading(true)
    try {
      const res = await api.chatStream(activeId, text, activeConvId)
      if (!res.ok) throw new Error('Stream failed')

      // Add user message immediately
      const userMsg = {
        id: Date.now(),
        role: 'user',
        content: text,
        citations: '[]',
        created_at: new Date().toISOString(),
      }
      setMessages(ms => [...ms, userMsg])

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''
      let assistantCitations = '[]'
      let newConvId = activeConvId
      let buffer = ''

      // Add placeholder assistant message
      const placeholderId = Date.now() + 1
      setMessages(ms => [...ms, {
        id: placeholderId,
        role: 'assistant',
        content: '',
        citations: '[]',
        created_at: new Date().toISOString(),
      }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          // If there's remaining buffer, try to parse it too
          if (buffer) {
            const lines = buffer.split('\n')
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6))
                  if (data.type === 'done') {
                    assistantContent = data.content
                    setMessages(ms => {
                      const updated = [...ms]
                      if (updated[updated.length - 1]?.id === placeholderId) {
                        updated[updated.length - 1] = { ...updated[updated.length - 1], content: assistantContent, citations: JSON.stringify(data.citations || []) }
                      }
                      return updated
                    })
                  }
                } catch(e) {}
              }
            }
          }
          break
        }
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'token') {
              assistantContent += data.content
              setMessages(ms => {
                const updated = [...ms]
                const last = updated[updated.length - 1]
                if (last && last.id === placeholderId) {
                  updated[updated.length - 1] = { ...last, content: assistantContent }
                }
                return updated
              })
            } else if (data.type === 'done') {
              assistantContent = data.content
              assistantCitations = JSON.stringify(data.citations || [])
              setMessages(ms => {
                const updated = [...ms]
                const last = updated[updated.length - 1]
                if (last && last.id === placeholderId) {
                  updated[updated.length - 1] = {
                    ...last,
                    content: assistantContent,
                    citations: assistantCitations,
                  }
                }
                return updated
              })
            } else if (data.type === 'saved') {
              newConvId = data.conversation_id
              if (!activeConvId) {
                setActiveConvId(data.conversation_id)
              }
            }
          } catch (e) {
            console.error("Stream parse error:", e)
          }
        }
      }

      // Refresh conversations
      api.listConversations(activeId).then(setConversations).catch(() => {})
    } catch (err) {
      console.error(err)
      alert('Error al enviar mensaje: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleNewConv = async () => {
    setActiveConvId(null)
    setMessages([])
  }

  const handleSelectConv = async (convId) => {
    setActiveConvId(convId)
    try {
      const msgs = await api.listMessages(activeId, convId)
      setMessages(msgs)
    } catch {
      setMessages([])
    }
  }

  const handleRegenerate = async (msgToRegenerate) => {
    if (loading) return
    const idx = messages.findIndex(m => m.id === msgToRegenerate.id)
    if (idx < 1) return
    const prevMsg = messages[idx - 1]
    if (prevMsg && prevMsg.role === 'user') {
      handleSendMessage(prevMsg.content)
    }
  }

  const useWideLayout = tweakState.chatLayout === 'split' && view === 'chat'

  if (!activeAssistant && view !== 'new' && view !== 'settings') {
    return (
      <div className="app">
        <TitleBar view={view} />
        <div className="workspace">
          <Sidebar
            assistants={assistants}
            activeId={activeId}
            onSelect={handleSelectAssistant}
            onNewAssistant={handleNewAssistant}
            view={view}
            setView={setView}
          />
          <main className="main">
            {view === 'new' ? (
              <ConfigView isNew onSave={handleSaveAssistant} />
            ) : (
              <div className="welcome">
                <div className="welcome-card">
                  <h1>Léxos</h1>
                  <div className="lead">Crea tu primer asistente para empezar</div>
                  <button className="btn primary" onClick={handleNewAssistant} style={{ marginTop: 16 }}>
                    <Icon.plus /> Nuevo asistente
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
        <StatusBar view={view} />
      </div>
    )
  }

  return (
    <div className="app">
      <TitleBar
        activeAssistant={activeAssistant}
        view={view}
        onToggleTweaks={() => setTweaksOpen(v => !v)}
      />

      <div className={`workspace ${useWideLayout ? 'wide' : ''}`}>
        <Sidebar
          assistants={assistants}
          activeId={activeId}
          onSelect={handleSelectAssistant}
          onNewAssistant={handleNewAssistant}
          view={view}
          setView={setView}
        />

        <main className="main">
          {view === 'new' ? (
            <ConfigView isNew onSave={handleSaveAssistant} />
          ) : view === 'settings' ? (
            <SettingsView tweakState={tweakState} setTweakState={setTweakState} />
          ) : (
            <>
              <PaneHead
                assistant={activeAssistant}
                view={view}
                setView={setView}
                docsCount={docs.length}
                conversations={conversations}
                onNewConv={handleNewConv}
                onSelectConv={handleSelectConv}
                activeConvId={activeConvId}
              />
              {view === 'chat' && (
                <Chat
                  assistant={activeAssistant}
                  messages={messages}
                  onSend={handleSendMessage}
                  loading={loading}
                  conversations={conversations}
                  activeConvId={activeConvId}
                  onNewConv={handleNewConv}
                  onSelectConv={handleSelectConv}
                  citationStyle={tweakState.citationStyle}
                  activeCite={activeCite}
                  setActiveCite={setActiveCite}
                  onRegenerate={handleRegenerate}
                />
              )}
              {view === 'docs' && (
                <DocsView
                  assistant={activeAssistant}
                  docs={docs}
                  onUpload={handleUploadDoc}
                  onDelete={handleDeleteDoc}
                />
              )}
              {view === 'config' && (
                <ConfigView
                  assistant={activeAssistant}
                  onSave={handleSaveAssistant}
                  onDelete={handleDeleteAssistant}
                />
              )}
            </>
          )}
        </main>

        {useWideLayout && (
          <RightRail messages={messages} assistant={activeAssistant} />
        )}
      </div>

      <StatusBar
        assistant={activeAssistant}
        view={view}
        docsCount={docs.length}
        messages={messages}
      />

      {tweaksOpen && (
        <Tweaks
          state={tweakState}
          setState={setTweakState}
          onClose={() => setTweaksOpen(false)}
        />
      )}

      {!tweaksOpen && (
        <button
          onClick={() => setTweaksOpen(true)}
          className="btn"
          style={{
            position: 'fixed',
            bottom: 38, right: 18,
            boxShadow: '0 4px 12px -2px rgba(0,0,0,0.15)',
            zIndex: 30,
          }}
          title="Abrir panel de tweaks"
        >
          <Icon.sliders /> tweaks
        </button>
      )}
    </div>
  )
}

function TitleBar({ activeAssistant, view, onToggleTweaks }) {
  return (
    <div className="titlebar">
      <div className="tb-dots">
        <div className="tb-dot r" />
        <div className="tb-dot y" />
        <div className="tb-dot g" />
      </div>
      <div className="tb-crumbs">
        <span>léxos</span>
        <span>/</span>
        <b>{activeAssistant?.handle ?? '—'}</b>
        <span>/</span>
        <span>{view}</span>
      </div>
      <div className="tb-right">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span className="dot-live" /> online
        </span>
        <span>v1.0.0</span>
      </div>
    </div>
  )
}

function PaneHead({ assistant, view, setView, docsCount, conversations, onNewConv, onSelectConv, activeConvId }) {
  return (
    <>
      <div className="pane-head">
        <div className="ph-ident">
          <Sigil initials={assistant.initials} color={assistant.color} size={34} />
          <div className="ph-title">
            <div className="ph-name">
              <span className="hash">#</span><b>{assistant.handle}</b>
              <span className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 8, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                {assistant.model}
              </span>
            </div>
            <div className="ph-meta">
              <span>{assistant.description}</span>
              <span>·</span>
              <span>{assistant.docs_count} docs · {assistant.messages_count} msgs</span>
            </div>
          </div>
        </div>
        <div className="ph-actions">
          <button className="btn sm" onClick={() => setView('config')}><Icon.edit /> editar</button>
        </div>
      </div>

      <div className="tabs">
        <div className={`tab ${view === 'chat' ? 'active' : ''}`} onClick={() => setView('chat')}>
          chat
        </div>
        <div className={`tab ${view === 'docs' ? 'active' : ''}`} onClick={() => setView('docs')}>
          documentos <span className="tab-count">{docsCount}</span>
        </div>
        <div className={`tab ${view === 'config' ? 'active' : ''}`} onClick={() => setView('config')}>
          instrucciones
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10, fontSize: 10.5, color: 'var(--muted)' }}>
          {conversations.length > 0 && (
            <select
              value={activeConvId || ''}
              onChange={(e) => e.target.value && onSelectConv(e.target.value)}
              style={{
                background: 'transparent', border: '1px solid var(--rule)',
                color: 'var(--fg)', fontFamily: 'var(--font-mono)', fontSize: 10,
                padding: '2px 6px', borderRadius: 2,
              }}
            >
              {conversations.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          )}
          <button className="btn sm ghost" onClick={onNewConv}><Icon.plus /> nueva</button>
        </div>
      </div>
    </>
  )
}

function StatusBar({ assistant, view, docsCount = 0, messages = [] }) {
  const tokens = messages.reduce((a, m) => a + Math.ceil((m.content?.length || 0) / 4), 0)
  return (
    <div className="statusbar">
      {assistant && (
        <>
          <span className="sb-item accent">
            <span className="sb-dot" /> #{assistant.handle}
          </span>
          <span className="sb-item">namespace: assistant_{assistant.id}</span>
          <span className="sb-item">{docsCount} docs · {assistant.messages_count} msgs</span>
        </>
      )}
      <span className="spacer" />
      <span className="sb-item">tokens ctx: {tokens.toLocaleString()}</span>
      <span className="sb-item">{view}</span>
      <span className="sb-item">Azure AI Foundry · Qdrant</span>
    </div>
  )
}
