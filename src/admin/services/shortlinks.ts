import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore'

import { db, isFirebaseConfigured } from '@/lib/firebase'
import {
  isAllowedShortLinkTarget,
  isValidShortLinkSlug,
  sanitizeUtmValue,
  type ShortLinkDraft,
  type ShortLinkRecord,
} from '@/lib/shortlinks'

/**
 * Firestore CRUD for first-party short links (`short_links/{slug}`).
 *
 * Writes require admin auth (`firestore.rules`) and validate both slug syntax
 * and the internal-route allowlist client-side before touching Firestore.
 * Falls back cleanly to local state when Firebase is unconfigured (demo mode).
 */

const COLLECTION = 'short_links'

interface ShortLinkDoc {
  slug?: string
  targetPath?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  label?: string
  createdAt?: string
  updatedAt?: string
}

function decodeShortLink(id: string, data: ShortLinkDoc): ShortLinkRecord | null {
  const slug = typeof data.slug === 'string' && data.slug ? data.slug : id
  const targetPath = typeof data.targetPath === 'string' ? data.targetPath : ''
  const utmSource = typeof data.utmSource === 'string' ? data.utmSource : ''
  const utmMedium = typeof data.utmMedium === 'string' ? data.utmMedium : ''
  if (!isValidShortLinkSlug(slug) || !isAllowedShortLinkTarget(targetPath)) {
    return null
  }
  const now = new Date().toISOString()
  return {
    slug,
    targetPath,
    utmSource,
    utmMedium,
    utmCampaign: typeof data.utmCampaign === 'string' ? data.utmCampaign : '',
    ...(typeof data.label === 'string' && data.label.trim() ? { label: data.label.trim() } : {}),
    createdAt: typeof data.createdAt === 'string' && data.createdAt ? data.createdAt : now,
    updatedAt: typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : now,
  }
}

export function subscribeShortLinks(
  onData: (links: ShortLinkRecord[]) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    onData([])
    return () => {}
  }

  const q = query(collection(db, COLLECTION), orderBy('updatedAt', 'desc'))
  return onSnapshot(
    q,
    (snap) => {
      const records = snap.docs
        .map((entry) => decodeShortLink(entry.id, entry.data() as ShortLinkDoc))
        .filter((item): item is ShortLinkRecord => item !== null)
      onData(records)
    },
    (error) => onError?.(error),
  )
}

export async function saveShortLink(
  draft: ShortLinkDraft,
  existingCreatedAt?: string,
): Promise<ShortLinkRecord> {
  const slug = draft.slug.trim().toLowerCase()
  const targetPath = draft.targetPath.trim()
  const utmSource = sanitizeUtmValue(draft.utmSource)?.toLowerCase() ?? ''
  const utmMedium = sanitizeUtmValue(draft.utmMedium)?.toLowerCase() ?? ''
  const utmCampaign = sanitizeUtmValue(draft.utmCampaign)?.toLowerCase() ?? ''
  const label = sanitizeUtmValue(draft.label)

  if (!isValidShortLinkSlug(slug)) {
    throw new Error('Slug inválido: use de 2 a 32 caracteres [a-z0-9-].')
  }
  if (!isAllowedShortLinkTarget(targetPath)) {
    throw new Error('Destino inválido: apenas rotas internas permitidas do portfólio.')
  }
  if (!utmSource || !utmMedium) {
    throw new Error('Preencha utm_source e utm_medium.')
  }

  const now = new Date().toISOString()
  const record: ShortLinkRecord = {
    slug,
    targetPath,
    utmSource,
    utmMedium,
    utmCampaign,
    ...(label ? { label } : {}),
    createdAt: existingCreatedAt || now,
    updatedAt: now,
  }

  if (!isFirebaseConfigured || !db) {
    return record
  }

  await setDoc(doc(db, COLLECTION, slug), {
    slug: record.slug,
    targetPath: record.targetPath,
    utmSource: record.utmSource,
    utmMedium: record.utmMedium,
    ...(record.utmCampaign ? { utmCampaign: record.utmCampaign } : {}),
    ...(record.label ? { label: record.label } : {}),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  })

  return record
}

export async function deleteShortLink(slug: string): Promise<void> {
  const clean = slug.trim().toLowerCase()
  if (!isValidShortLinkSlug(clean)) {
    throw new Error('Slug inválido.')
  }
  if (!isFirebaseConfigured || !db) return
  await deleteDoc(doc(db, COLLECTION, clean))
}
