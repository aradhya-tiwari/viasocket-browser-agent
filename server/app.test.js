import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from './app.js'
import { embarkoUserId } from './user.js'

const withAi = (ai) => createApp({ user: () => ({ ai }) }, () => 'u1')

const post = (app, body, headers = {}, id = 'browser-1') => app.request(`/api/threads/${id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body })

test('a message is sent over the websocket delivery; bad input and other sites are refused', async () => {
  const sent = []
  const app = withAi({ send: async (p) => { sent.push(p); return { messageId: 'm1' } } })
  const ok = await post(app, '{"message":" hi "}')
  assert.equal(ok.status, 202)
  assert.deepEqual(await ok.json(), { messageId: 'm1' })
  assert.equal(sent[0].delivery, 'rtlayer')
  assert.equal(sent[0].message, 'hi')
  assert.equal((await post(app, '{}')).status, 400)
  assert.equal((await post(app, 'not json')).status, 400)
  assert.equal((await post(app, '{"message":"x"}', {}, 'other-1')).status, 400)
  assert.equal((await post(app, '{"message":"x"}', { 'content-type': 'text/plain', origin: 'https://evil.example' })).status, 403)
  assert.equal(sent.length, 1)
})

test('a viaSocket error keeps its status and reason', async () => {
  const app = withAi({ send: async () => { throw Object.assign(new Error('No AI credits left'), { status: 402 }) } })
  const res = await post(app, '{"message":"x"}')
  assert.equal(res.status, 402)
  assert.deepEqual(await res.json(), { error: 'No AI credits left' })
})

test('when hosted, only a signed-in member gets in, as their own user', async () => {
  const users = []
  const app = createApp({ user: (id) => { users.push(id); return { ai: { rtlayerToken: async () => ({}) } } } }, embarkoUserId)
  const get = (headers) => app.request('/api/socket', { headers })
  assert.equal((await get({})).status, 401)
  assert.equal((await get({ 'X-Embarko-Visitor': 'password' })).status, 401)
  assert.equal((await get({ 'X-Embarko-User-Id': '7' })).status, 401)
  assert.equal((await get({ 'X-Embarko-Visitor': 'member', 'X-Embarko-User-Id': '7' })).status, 200)
  assert.deepEqual(users, ['embarko-7'])
})
