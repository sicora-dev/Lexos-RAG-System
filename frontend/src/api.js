const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (options.raw) return res
  if (res.status === 204) return null
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  // Assistants
  listAssistants: () => request('/assistants/'),
  createAssistant: (data) => request('/assistants/', { method: 'POST', body: JSON.stringify(data) }),
  getAssistant: (id) => request(`/assistants/${id}`),
  updateAssistant: (id, data) => request(`/assistants/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAssistant: (id) => request(`/assistants/${id}`, { method: 'DELETE' }),

  // Documents
  listDocuments: (assistantId) => request(`/assistants/${assistantId}/documents`),
  uploadDocument: (assistantId, file) => {
    const formData = new FormData()
    formData.append('file', file)
    return fetch(`${BASE}/assistants/${assistantId}/documents`, {
      method: 'POST',
      body: formData,
    }).then(r => {
      if (!r.ok) throw new Error('Upload failed')
      return r.json()
    })
  },
  getDocument: (assistantId, docId) => request(`/assistants/${assistantId}/documents/${docId}`),
  deleteDocument: (assistantId, docId) => request(`/assistants/${assistantId}/documents/${docId}`, { method: 'DELETE' }),

  // Conversations
  listConversations: (assistantId) => request(`/assistants/${assistantId}/conversations`),
  createConversation: (assistantId) => request(`/assistants/${assistantId}/conversations`, { method: 'POST' }),
  deleteConversation: (assistantId, convId) => request(`/assistants/${assistantId}/conversations/${convId}`, { method: 'DELETE' }),
  listMessages: (assistantId, convId) => request(`/assistants/${assistantId}/conversations/${convId}/messages`),

  // Chat
  chat: (assistantId, message, conversationId) =>
    request(`/assistants/${assistantId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message, conversation_id: conversationId }),
    }),

  chatStream: (assistantId, message, conversationId) =>
    fetch(`${BASE}/assistants/${assistantId}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, conversation_id: conversationId }),
    }),

  // Models (Azure AI Foundry deployments)
  listModels: () => request('/models/'),
}
