// A run is one task and everything the agent did for it. applyEvent adds one websocket message to it.
// The messages: https://viasocket.com/docs/ai/websocket.md

export const newRun = (task) => ({
  task,
  messageId: null,
  status: 'running', // then 'done' or 'failed'
  steps: [], // { id, name, status, startedAt, endedAt, result }
  liveUrl: null, // the agent's browser, to show in the page
  needsUser: null, // the same browser, when the agent is stuck and the user has to act in it
  answer: null,
  note: null,
  error: null
})

// viaSocket's history as finished runs. A message and its answer share one messageId.
export const runsFromHistory = (messages) => messages.filter((m) => m.role === 'user').map((m) => ({
  ...newRun(m.content),
  messageId: m.messageId,
  status: 'done',
  answer: findAnswer(messages, m.messageId)
}))

export const findAnswer = (messages, messageId) =>
  messages.find((m) => m.role === 'assistant' && m.messageId === messageId)?.content ?? null

export function applyEvent(run, raw, now = Date.now()) {
  const { error, live_url, response } = parse(raw) ?? {}
  if (error) return finishRun(run, { status: 'failed', error: asText(error) }, now)
  if (live_url) return { ...run, needsUser: httpsUrl(live_url), liveUrl: httpsUrl(live_url) ?? run.liveUrl }
  if (response?.result) return [].concat(response.result).reduce((r, result) => finishStep(r, result, now), run)
  if (response?.Name) return [].concat(response.Name).reduce((r, name) => startStep(r, name, now), run)
  if (response?.data?.content !== undefined) {
    const { content, finish_reason } = response.data
    return finishRun(run, { status: 'done', answer: asText(content), note: NOTES[finish_reason] ?? null }, now)
  }
  return run // anything else is to be ignored
}

const NOTES = {
  maximum_iteration_limit_reached: 'Stopped at the limit of 30 tool rounds. Send "continue" to go on.',
  truncated: 'The answer was cut at the model’s length limit.'
}

function startStep(run, name, now) {
  return { ...run, steps: [...run.steps, { id: run.steps.length, name, status: 'running', startedAt: now }] }
}

function finishStep(run, { name, content }, now) {
  // When the start was missed, the step is added now.
  const { steps } = run.steps.some(isOpen(name)) ? run : startStep(run, name, now)
  const open = steps.find(isOpen(name))
  const previousUrl = steps.findLast((step) => step.result?.url)?.result.url
  const { liveUrl, ...result } = describeResult(content, previousUrl)
  return {
    ...run,
    liveUrl: name === 'Gtwy_Browser' && liveUrl ? liveUrl : run.liveUrl,
    steps: steps.map((step) => (step === open ? { ...step, status: 'done', endedAt: now, result } : step))
  }
}

function finishRun(run, changes, now) {
  const steps = run.steps.map((step) => (step.status === 'running' ? { ...step, status: 'ended', endedAt: now } : step))
  return { ...run, ...changes, steps }
}

const isOpen = (name) => (step) => step.name === name && step.status === 'running'

// The browser answers { url, title, snapshot, live_url }: the page after the step. The websocket never says which
// action ran (click, type, scroll), so the label says only what the page shows. Other tools: just their text.
function describeResult(content, previousUrl) {
  const data = parse(content)
  if (!data || typeof data !== 'object') return { text: clean(data) }
  const { url, title, snapshot, live_url, ...rest } = data
  if (!/^https?:\/\//i.test(url)) return { text: clean(snapshot ?? { title, ...rest }), liveUrl: httpsUrl(live_url) }
  return {
    url,
    label: `${url === previousUrl ? 'Same page' : 'Opened'}: ${clean(title) || url}`,
    text: clean(snapshot ?? rest),
    liveUrl: httpsUrl(live_url)
  }
}

function parse(value) {
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return value }
}

const asText = (value) => (typeof value === 'string' ? value : JSON.stringify(value ?? '', null, 2))
const clean = (value) => (value == null ? '' : asText(value).replace(/<<<(END_)?UNTRUSTED_WEB_CONTENT>>>\n?/g, '').trim())
const httpsUrl = (value) => (/^https:\/\//i.test(value) ? value : null)
