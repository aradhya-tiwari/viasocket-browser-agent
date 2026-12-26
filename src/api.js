import rtlayer from 'rtlayer-client'

const RTLayer = rtlayer.default ?? rtlayer // the package is CommonJS

async function request(path, body) {
  const options = body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
  const res = await fetch(`/api${path}`, options)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`)
  return data
}

export const sendMessage = (threadId, message) => request(`/threads/${threadId}/messages`, { message })
export const getMessages = async (threadId) => (await request(`/threads/${threadId}/messages`)).messages

let socket // { client, channelPrefix }: one websocket for the whole page

// Calls onEvent for each message on the thread's channel. Returns a function that stops it.
export function listen(threadId, onEvent, onError) {
  let listener
  let stopped = false
  async function start() {
    if (!socket) {
      const { orgId, serviceId, token, channelPrefix } = await request('/socket')
      socket = { client: RTLayer(orgId, serviceId, token), channelPrefix }
    }
    if (!stopped) listener = socket.client.on(socket.channelPrefix + threadId, onEvent)
  }
  start().catch((error) => !stopped && onError(error))
  return () => {
    stopped = true
    listener?.remove()
  }
}

// Not client.on('open'): rtlayer-client would also try to join a channel named "open".
export const isOnline = () => socket?.client.ws?.readyState === WebSocket.OPEN
