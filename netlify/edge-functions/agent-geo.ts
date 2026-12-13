import type { Config, Context } from '@netlify/edge-functions'

import { handleEdgeGeo } from '../lib/geo.ts'

export default function handler(request: Request, context: Context) {
  return handleEdgeGeo(request, context.geo)
}

export const config: Config = {
  path: '/agent/v1/geo',
}
