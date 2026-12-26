import { Fragment, useState } from 'react'
import Markdown from 'react-markdown'
import Scroll from './Scroll.jsx'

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
        <button className="plain" onClick={newChat} disabled={running}>New chat</button>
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
