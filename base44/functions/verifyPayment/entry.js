import { createClientFromRequest } from 'npm:@base44/sdk@0.8.68'
// A UTR is only a reference. Settlement must be reconciled with the merchant's provider.
Deno.serve(async (req) => {
  try {
    const client = createClientFromRequest(req)
    if (!(await client.auth.me())?.id)
      return Response.json({ error: 'Sign in required' }, { status: 401 })
    const { utr } = await req.json()
    if (typeof utr !== 'string' || !/^\d{12}$/.test(utr))
      return Response.json({ error: 'Enter a 12-digit UTR.' })
    const duplicate = await client.asServiceRole.entities.Order.filter({
      utr_number: utr,
    })
    return Response.json(
      duplicate.length
        ? { error: 'This reference was already submitted.' }
        : { valid: true, settled: false },
    )
  } catch {
    return Response.json(
      { error: 'Reference check unavailable.' },
      { status: 400 },
    )
  }
})
