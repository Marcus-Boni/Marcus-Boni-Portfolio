import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore'

import { db, isFirebaseConfigured } from '@/lib/firebase'

import { cloneDefaultContent, defaultSiteContent } from './defaults'
import { ensureContentIds } from './ids'
import type { Project, SiteContent } from './types'

const CONTENT_PATH = ['content', 'site'] as const

/**
 * Inherit default `home` visibility and `demo` media for projects stored in
 * Firestore prior to those fields existing. Explicit values saved in `/admin`
 * always win, and no `undefined` properties are ever attached (Firestore's
 * `setDoc` rejects `undefined` values).
 */
function hydrateProjects(stored: Project[] | undefined, fallback: Project[]): Project[] {
  if (!stored) return fallback
  const byUrl = new Map(fallback.map((p) => [p.url.trim().toLowerCase(), p]))
  const byTitle = new Map(fallback.map((p) => [p.title.trim().toLowerCase(), p]))
  return stored.map((project) => {
    const match =
      byUrl.get(project.url.trim().toLowerCase()) ??
      byTitle.get(project.title.trim().toLowerCase())
    if (!match) return project
    const next: Project = { ...project }
    if (next.home === undefined && match.home !== undefined) {
      next.home = match.home
    }
    if (next.liveUrl === undefined && match.liveUrl !== undefined) {
      next.liveUrl = match.liveUrl
    }
    if (next.demo === undefined && match.demo !== undefined) {
      next.demo = structuredClone(match.demo)
    }
    return next
  })
}

/**
 * Merge a (possibly partial) Firestore payload over the static defaults so the
 * site never renders with missing fields, even if the stored doc predates a
 * schema addition.
 */
export function mergeContent(partial: Partial<SiteContent> | undefined): SiteContent {
  if (!partial) return cloneDefaultContent()
  const fallback = cloneDefaultContent()
  return ensureContentIds({
    profile: { ...defaultSiteContent.profile, ...partial.profile },
    projects: hydrateProjects(partial.projects, fallback.projects),
    experience: partial.experience ?? fallback.experience,
    techStack: partial.techStack ?? fallback.techStack,
    socials: partial.socials ?? fallback.socials,
    updatedAt: partial.updatedAt,
  })
}

/** Live-subscribe to the content doc. Returns an unsubscribe (no-op if offline). */
export function subscribeSiteContent(
  onData: (content: SiteContent) => void,
  onError?: (error: Error) => void,
): () => void {
  if (!isFirebaseConfigured || !db) {
    onData(cloneDefaultContent())
    return () => {}
  }
  const ref = doc(db, ...CONTENT_PATH)
  return onSnapshot(
    ref,
    (snap) => onData(mergeContent(snap.data() as Partial<SiteContent>)),
    (error) => onError?.(error),
  )
}

/** One-shot read of the content doc, falling back to defaults. */
export async function fetchSiteContent(): Promise<SiteContent> {
  if (!isFirebaseConfigured || !db) return cloneDefaultContent()
  const snap = await getDoc(doc(db, ...CONTENT_PATH))
  return mergeContent(snap.data() as Partial<SiteContent> | undefined)
}

/** Persist the full content payload (admin only). */
export async function saveSiteContent(content: SiteContent): Promise<void> {
  if (!db) throw new Error('Firestore not configured')
  const payload: SiteContent = { ...content, updatedAt: new Date().toISOString() }
  await setDoc(doc(db, ...CONTENT_PATH), payload)
}

/** Overwrite stored content with the static defaults. */
export async function resetSiteContent(): Promise<void> {
  await saveSiteContent(cloneDefaultContent())
}
