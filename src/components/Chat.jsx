import { Fragment, useState } from 'react'
import Markdown from 'react-markdown'
import Scroll from './Scroll.jsx'

const GITHUB_URL = 'https://github.com/aradhya-tiwari/viasocket-browser-agent'
const EXAMPLES = [
  'Open news.ycombinator.com and tell me the top 5 stories',
  'Go to en.wikipedia.org, search for "Ada Lovelace" and summarise the first paragraph',
  'Open books.toscrape.com and find the cheapest travel book'
]

export default function Chat({ agent }) {
  const { runs, loaded, online, running, ready, problem, send, newChat } = agent
  return (
    <section className="chat">
      <header>
        <h1>Browser Agent</h1>
        <span className={online ? 'dot on' : 'dot'}>{online ? 'Live' : 'Connecting…'}</span>
        <NewTabLink className="github" href={GITHUB_URL} aria-label="GitHub" title="GitHub"><GitHubIcon /></NewTabLink>
        <button onClick={newChat} disabled={running}>New chat</button>
      </header>
      <Scroll className="messages" watch={runs}>
        {loaded && !runs.length && (
          <div className="empty">
            <p>Give me something to do on the web. Every browser step shows up beside this chat.</p>
            {EXAMPLES.map((task) => <button key={task} onClick={() => send(task)} disabled={!ready}>{task}</button>)}
          </div>
        )}
        {runs.map((run, i) => (
          <Fragment key={i}>
            <div className="bubble user">{run.task}</div>
            <Reply run={run} />
          </Fragment>
        ))}
      </Scroll>
      {problem && <p className="error" role="alert">{problem}</p>}
      <TaskForm send={send} ready={ready} running={running} />
    </section>
  )
}

function Reply({ run }) {
  return (
    <div className="bubble agent">
      {run.status === 'running' && <span className="pulse">{run.steps.length ? `Working, step ${run.steps.length}` : 'Thinking'}…</span>}
      {run.needsUser && (
        <p className="live">
          The browser needs you. Finish the step in the live view, or <NewTabLink href={run.needsUser}>open it in a new tab</NewTabLink>, then reply “done”.
        </p>
      )}
      {run.answer && <Markdown components={{ a: ({ href, children }) => <NewTabLink href={href}>{children}</NewTabLink> }}>{run.answer}</Markdown>}
      {run.note && <p className="muted">{run.note}</p>}
      {run.error && <p className="error" role="alert">{run.error}</p>}
    </div>
  )
}

const GitHubIcon = () => (
  <svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
)

const NewTabLink = (props) => <a {...props} target="_blank" rel="noreferrer" />

function TaskForm({ send, ready, running }) {
  const [task, setTask] = useState('')
  const canSend = ready && task.trim()

  function submit(event) {
    event.preventDefault()
    if (!canSend) return
    send(task.trim())
    setTask('')
  }

  return (
    <form onSubmit={submit}>
      <textarea
        value={task}
        rows={2}
        aria-label="Task"
        placeholder="What should I do in the browser?"
        onChange={(e) => setTask(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e) }}
      />
      <button disabled={!canSend}>{running ? 'Working…' : 'Send'}</button>
    </form>
  )
}
