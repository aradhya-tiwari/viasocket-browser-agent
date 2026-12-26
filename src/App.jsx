import Activity from './components/Activity.jsx'
import Chat from './components/Chat.jsx'
import { useAgent } from './useAgent.js'

export default function App() {
  const agent = useAgent()
  return (
    <div className="app">
      <Chat agent={agent} />
      <Activity runs={agent.runs} />
    </div>
  )
}
