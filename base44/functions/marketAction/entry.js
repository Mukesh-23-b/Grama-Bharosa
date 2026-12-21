import { createClientFromRequest } from 'npm:@base44/sdk@0.8.68'
import { transact } from './domain.js'
Deno.serve(async (req) => {
  try {
    const client = createClientFromRequest(req),
      user = await client.auth.me()
    if (!user?.id)
      return Response.json({ error: 'Sign in required' }, { status: 401 })
    const e = client.asServiceRole.entities
    const store = {
      get: (t, id) => e[t].get(id),
      filter: (t, q) => e[t].filter(q),
      create: (t, x) => e[t].create(x),
      update: (t, id, x) => e[t].update(id, x),
    }
    const { action, data } = await req.json()
    return Response.json(
      (await transact(store, user, action, data)) ?? { ok: true },
    )
  } catch (e) {
    return Response.json({ error: e.message || 'Operation failed.' })
  }
})
