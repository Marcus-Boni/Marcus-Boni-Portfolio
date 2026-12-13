import {
  ALLOWED_SHORT_LINK_STATIC_TARGETS,
  SHORT_LINK_BLOG_SLUG_REGEX,
  SHORT_LINK_SLUG_REGEX,
  SITE_ORIGIN,
  buildShortLinkDestination,
  extractShortLinkSlug,
  isAllowedShortLinkTarget,
  isValidShortLinkSlug,
  sanitizeUtmValue,
  type ShortLinkTarget,
} from '../../netlify/lib/shortlink-rules'

export {
  ALLOWED_SHORT_LINK_STATIC_TARGETS,
  SHORT_LINK_BLOG_SLUG_REGEX,
  SHORT_LINK_SLUG_REGEX,
  SITE_ORIGIN,
  buildShortLinkDestination,
  extractShortLinkSlug,
  isAllowedShortLinkTarget,
  isValidShortLinkSlug,
  sanitizeUtmValue,
  type ShortLinkTarget,
}

export interface ShortLinkRecord {
  slug: string
  targetPath: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
  label?: string
  createdAt: string
  updatedAt: string
}

export interface ShortLinkDraft {
  slug: string
  targetPath: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
  label?: string
}

export interface ShortLinkPreset {
  id: 'linkedin' | 'cv' | 'github' | 'ig' | 'wpp' | 'email'
  slug: string
  targetPath: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
}

/** Portfolio-focused quick presets for `/r/:slug` creation in `/admin/analytics`. */
export const SHORT_LINK_PRESETS: readonly ShortLinkPreset[] = [
  {
    id: 'linkedin',
    slug: 'linkedin',
    targetPath: '/',
    utmSource: 'linkedin',
    utmMedium: 'profile',
    utmCampaign: 'portfolio',
  },
  {
    id: 'cv',
    slug: 'cv',
    targetPath: '/',
    utmSource: 'cv',
    utmMedium: 'pdf',
    utmCampaign: 'curriculo',
  },
  {
    id: 'github',
    slug: 'github',
    targetPath: '/',
    utmSource: 'github',
    utmMedium: 'readme',
    utmCampaign: 'profile',
  },
  {
    id: 'ig',
    slug: 'ig',
    targetPath: '/',
    utmSource: 'instagram',
    utmMedium: 'bio',
    utmCampaign: 'social',
  },
  {
    id: 'wpp',
    slug: 'wpp',
    targetPath: '/',
    utmSource: 'whatsapp',
    utmMedium: 'share',
    utmCampaign: 'contato',
  },
  {
    id: 'email',
    slug: 'email',
    targetPath: '/',
    utmSource: 'email',
    utmMedium: 'email',
    utmCampaign: 'assinatura',
  },
] as const

/** Normalizes user input toward a valid `[a-z0-9-]` short-link slug (max 32 chars). */
export function normalizeShortLinkSlug(raw: string): string {
  return raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 32)
}

/** Builds the canonical short URL `https://marcusboni.com.br/r/<slug>`. */
export function buildShortUrl(slug: string, origin: string = SITE_ORIGIN): string {
  const clean = slug.trim()
  return `${origin.replace(/\/+$/, '')}/r/${clean}`
}

export type ShortLinkValidationErrorKey =
  | 'slug'
  | 'targetPath'
  | 'utmSource'
  | 'utmMedium'
  | 'utmCampaign'

export function validateShortLinkDraft(
  draft: ShortLinkDraft,
): Partial<Record<ShortLinkValidationErrorKey, true>> {
  const errors: Partial<Record<ShortLinkValidationErrorKey, true>> = {}
  if (!isValidShortLinkSlug(draft.slug.trim())) errors.slug = true
  if (!isAllowedShortLinkTarget(draft.targetPath.trim())) errors.targetPath = true
  const source = sanitizeUtmValue(draft.utmSource)
  const medium = sanitizeUtmValue(draft.utmMedium)
  if (!source) errors.utmSource = true
  if (!medium) errors.utmMedium = true
  if (draft.utmCampaign.trim().length > 80) errors.utmCampaign = true
  return errors
}
