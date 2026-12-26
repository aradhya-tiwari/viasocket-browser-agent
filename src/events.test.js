import test from 'node:test'
import assert from 'node:assert/strict'
import { applyEvent, newRun, runsFromHistory } from './events.js'

test('the channel messages viaSocket sends become steps, a live view and an answer', () => {
  const start = JSON.stringify({ response: { function_call: true, Name: ['Gtwy_Browser'] } })
  const end = (live_url) => JSON.stringify({ response: { function_call: true, Name: ['Gtwy_Browser'], result: [{ name: 'Gtwy_Browser', content: JSON.stringify({ url: 'https://example.com/a', title: '<<<UNTRUSTED_WEB_CONTENT>>>\nPage A\n<<<END_UNTRUSTED_WEB_CONTENT>>>', snapshot: '- heading "A"', live_url }) }] } })
  let run = applyEvent(newRun(), start, 1000)
  assert.equal(run.steps[0].status, 'running')
  run = applyEvent(run, { response: { function_call: true, message: 'Continuing AI reasoning…' } })
  run = applyEvent(run, end('https://live.example/1'), 3000)
  assert.equal(run.steps.length, 1)
  assert.equal(run.steps[0].status, 'done')
  assert.equal(run.steps[0].result.label, 'Opened: Page A')
  assert.equal(run.liveUrl, 'https://live.example/1')
  run = applyEvent(applyEvent(run, start), end('javascript:alert(1)'))
  assert.equal(run.steps[1].result.label, 'Same page: Page A')
  assert.equal(run.liveUrl, 'https://live.example/1')
  assert.equal(run.needsUser, null)
  run = applyEvent(run, { handoff: true, live_url: 'https://live.example/x' })
  assert.equal(run.needsUser, 'https://live.example/x')
  run = applyEvent(run, { success: true, response: { data: { content: 'Done', finish_reason: 'completed' } } })
  assert.equal(run.status, 'done')
  assert.equal(run.answer, 'Done')
  assert.equal(applyEvent(newRun(), '{"success":false,"error":"boom"}').status, 'failed')
})

test('a result whose start was missed still becomes a step, and plain text is shown as it is', () => {
  const run = applyEvent(newRun('t'), { response: { Name: ['other'], result: [{ name: 'other', content: 'hello' }] } })
  assert.equal(run.steps.length, 1)
  assert.equal(run.steps[0].status, 'done')
  assert.equal(run.steps[0].result.text, 'hello')
  assert.equal(applyEvent(run, 'not json'), run)
})

test('history becomes finished runs, also for a task with no answer', () => {
  const runs = runsFromHistory([
    { role: 'user', content: 'a', messageId: '1' }, { role: 'assistant', content: 'A', messageId: '1' },
    { role: 'user', content: 'b', messageId: '2' }
  ])
  assert.deepEqual(runs.map((r) => [r.task, r.answer, r.status]), [['a', 'A', 'done'], ['b', null, 'done']])
})
