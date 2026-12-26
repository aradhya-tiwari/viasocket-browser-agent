# Browser Agent

A chat that does tasks in a real browser, with the live browser and every step beside it. React in front, Hono behind,
and [viaSocket](https://viasocket.com/docs/ai.md) (`viasocket-apps`) runs the AI, the browser and the chat history.

```bash
npm install
npm run setup   # sign in to viaSocket; writes the keys to .env
npm run dev     # http://127.0.0.1:5173
```

`npm test` runs the tests. `npm run build && npm start` serves everything on http://127.0.0.1:8787.

```
server/
  index.js        starts the server
  app.js          the agent's prompt and the three API routes
  viasocket.js    the viaSocket client; the keys stay here
  user.js         who is signed in, when hosted on Embarko
src/
  App.jsx         the page: chat on the left, activity on the right
  useAgent.js     the state of one chat
  api.js          calls to the server, and the websocket
  events.js       turns viaSocket's websocket messages into steps
  components/     Chat, Activity (live browser and steps), Scroll
```

Set `AI_MODEL` in `.env` to `gtwy:agent` or `gtwy:agent:best` for a stronger model that costs more credits.

On your computer there is no login: every chat belongs to one user (`demo-user`) and only this computer can open it.
Hosted on [Embarko](https://embarko.ai/docs/lock), the app opens only for your workspace, and each person has their own chats.
