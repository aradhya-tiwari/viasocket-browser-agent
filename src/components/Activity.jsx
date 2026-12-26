import { useEffect, useState } from 'react'
import Scroll from './Scroll.jsx'

const TOOL_NAMES = { Gtwy_Browser: 'Browser', Gtwy_Web_Search: 'Page reader', image_generation: 'Image maker' }

export default function Activity({ runs }) {
  const liveIndex = runs.findLastIndex((run) => run.liveUrl)
  const isEmpty = !runs.some(hasActivity)
  return (
    <section className="activity">
      <header><h2>Browser activity</h2></header>
      {liveIndex >= 0 && <LiveView key={liveIndex} url={runs[liveIndex].liveUrl} />}
      <Scroll className="steps" watch={runs}>
        {isEmpty && <p className="muted">No steps yet.</p>}
        {runs.map((run, i) => hasActivity(run) && <RunSteps key={i} run={run} />)}
      </Scroll>
    </section>
  )
}

const hasActivity = (run) => run.status === 'running' || run.steps.length > 0

// Every step brings a new link to the same browser, so the frame keeps its first one, or it would reload each time.
function LiveView({ url }) {
  const [frame, setFrame] = useState({ url, reloads: 0 })
  return (
    <div className="view">
      <iframe key={frame.reloads} src={frame.url} title="Live browser" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms" />
      <div className="line">
        <span className="muted">This is the agent’s real browser. You can click and type in it.</span>
        <button onClick={() => setFrame({ url, reloads: frame.reloads + 1 })}>Reload</button>
      </div>
    </div>
  )
}

function RunSteps({ run }) {
  const isThinking = run.status === 'running' && !run.steps.some((step) => step.status === 'running')
  return (
    <div className="run">
      <h3>{run.task}</h3>
      <ol>
        {run.steps.map((step) => <Step key={step.id} step={step} />)}
        {isThinking && <li className="step running"><span className="pulse">Deciding the next step…</span></li>}
      </ol>
    </div>
  )
}

function Step({ step }) {
  const { name, status, result } = step
  return (
    <li className={`step ${status}`}>
      <div className="line">
        <strong>{TOOL_NAMES[name] ?? name}</strong>
        <span>{status === 'running' ? 'working…' : result?.label}</span>
        <Elapsed step={step} />
      </div>
      {result?.url && <div className="url">{result.url}</div>}
      {result?.text && <details><summary>What the agent read</summary><pre>{result.text}</pre></details>}
    </li>
  )
}

function Elapsed({ step }) {
  const [now, setNow] = useState(Date.now)
  const running = step.status === 'running'
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [running])
  const seconds = Math.max(0, (step.endedAt ?? now) - step.startedAt) / 1000
  return <time>{seconds.toFixed(1)}s</time>
}
