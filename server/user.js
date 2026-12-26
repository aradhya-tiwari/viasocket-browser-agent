// Embarko adds these headers for a signed-in team member and removes any that a visitor sends.
// On a public app, or for a visitor with only the password, there is no user: null, so the API refuses.
// https://embarko.ai/docs/lock
export function embarkoUserId(c) {
  const id = c.req.header('X-Embarko-User-Id')
  return c.req.header('X-Embarko-Visitor') === 'member' && id ? `embarko-${id}` : null
}
