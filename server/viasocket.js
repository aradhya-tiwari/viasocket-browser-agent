import { ViaSocket } from 'viasocket-apps'

const missing = ['VIASOCKET_ORG_ID', 'VIASOCKET_PROJECT_ID', 'VIASOCKET_EMBED_SECRET'].filter((key) => !process.env[key])
if (missing.length) {
  console.error(`Missing in .env: ${missing.join(', ')}. Run: npm run setup`)
  process.exit(1)
}

export const viasocket = new ViaSocket({
  orgId: process.env.VIASOCKET_ORG_ID,
  projectId: process.env.VIASOCKET_PROJECT_ID,
  secret: process.env.VIASOCKET_EMBED_SECRET
})
