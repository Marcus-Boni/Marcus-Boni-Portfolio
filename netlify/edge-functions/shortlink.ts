import type { Config } from '@netlify/edge-functions'

import { handleShortLink } from '../lib/shortlink.ts'

export default async function handler(request: Request) {
  return await handleShortLink(request)
}

export const config: Config = {
  path: ['/r', '/r/*'],
}
