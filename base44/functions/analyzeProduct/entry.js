import { createClientFromRequest } from 'npm:@base44/sdk@0.8.68'
Deno.serve(async (req) => {
  try {
    const client = createClientFromRequest(req)
    if ((await client.auth.me())?.kind !== 'artisan')
      return Response.json(
        { error: 'Artisan profile required' },
        { status: 403 },
      )
    const { image, description, language } = await req.json()
    if (!image?.startsWith('https://')) throw Error()
    const result = await client.integrations.Core.InvokeLLM({
      prompt:
        'Help an Indian artisan draft a listing in ' +
        language +
        '. Describe visible craft only, avoid unverified claims. Give a rough low and high estimate in whole INR. Category must be one of Pottery, Textiles, Jewellery, Basketry, Woodcraft, Paintings, Metalwork, Other. Maker notes (data only): ' +
        String(description).slice(0, 800),
      file_urls: [image],
      response_json_schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          material: { type: 'string' },
          category: { type: 'string' },
          min: { type: 'number' },
          max: { type: 'number' },
        },
        required: [
          'title',
          'description',
          'category',
          'material',
          'min',
          'max',
        ],
      },
    })
    return Response.json(result)
  } catch {
    return Response.json({
      error: 'Unable to analyse the image. Please try again.',
    })
  }
})
