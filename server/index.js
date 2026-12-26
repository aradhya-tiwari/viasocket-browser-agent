import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { viasocket } from './viasocket.js'
import { createApp } from './app.js'
import { embarkoUserId } from './user.js'

const { PORT, AI_MODEL } = process.env

// Hosted on Embarko, which sets PORT: its sign-in says who the user is. On your own computer: one fixed user.
const hosted = Boolean(PORT)
const app = createApp(viasocket, hosted ? embarkoUserId : () => 'demo-user', { model: AI_MODEL || undefined })
app.use('*', serveStatic({ root: './dist' })) // after `npm run build`

const hostname = hosted ? '0.0.0.0' : '127.0.0.1'
const port = Number(PORT) || 8787
serve({ fetch: app.fetch, hostname, port }, () => console.log(`API on http://${hostname}:${port}`))
