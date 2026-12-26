import { useEffect, useState } from 'react'
import { getMessages, isOnline, listen, sendMessage } from './api.js'
import { applyEvent, findAnswer, newRun, runsFromHistory } from './events.js'

const newThreadId = () => `browser-${crypto.randomUUID()}`

// One chat with the agent: its runs, and the ways to add to them.
export function useAgent() {
  const [threadId, setThreadId] = useState(() => localStorage.getItem('threadId') ?? newThreadId())
  const [runs, setRuns] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [online, setOnline] = useState(false)
  const [problem, setProblem] = useState(null)

  const { status, messageId } = runs.at(-1) ?? {}
  const running = status === 'running'
  const ready = loaded && online && !running

  // Only the last run can be running.
  const updateRun = (change) => setRuns((all) => all.map((run) => (run.status === 'running' ? change(run) : run)))

  // Open the thread: load its history and listen to its channel.
  useEffect(() => {
    let open = true
    localStorage.setItem('threadId', threadId)
    setLoaded(false)
    const showProblem = (error) => open && setProblem(error.message)
    getMessages(threadId)
      .then((messages) => open && setRuns(runsFromHistory(messages)))
      .catch(showProblem)
      .finally(() => open && setLoaded(true))
    const stop = listen(threadId, (raw) => updateRun((run) => applyEvent(run, raw)), showProblem)
    return () => {
      open = false
      stop()
    }
  }, [threadId])

  useEffect(() => {
    const timer = setInterval(() => setOnline(isOnline()), 300)
    return () => clearInterval(timer)
  }, [])

  // An answer the websocket missed is in the history.
  useEffect(() => {
    if (!running || !messageId) return
    const timer = setInterval(async () => {
      const answer = findAnswer(await getMessages(threadId).catch(() => []), messageId)
      if (answer) updateRun((run) => (run.messageId === messageId ? applyEvent(run, { response: { data: { content: answer } } }) : run))
    }, 20_000)
    return () => clearInterval(timer)
  }, [running, messageId, threadId])

  async function send(task) {
    setProblem(null)
    setRuns((all) => [...all, newRun(task)])
    try {
      const sent = await sendMessage(threadId, task)
      updateRun((run) => ({ ...run, messageId: sent.messageId }))
    } catch (error) {
      updateRun((run) => applyEvent(run, { error: error.message }))
    }
  }

  function newChat() {
    setRuns([])
    setProblem(null)
    setThreadId(newThreadId())
  }

  return { runs, loaded, online, running, ready, problem, send, newChat }
}
