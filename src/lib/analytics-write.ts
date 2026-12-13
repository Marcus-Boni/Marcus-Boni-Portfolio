import { addDoc, collection, serverTimestamp } from 'firebase/firestore'

import { resolveSessionEdgeGeo } from '@/lib/analytics-geo'
import { db, isFirebaseConfigured } from '@/lib/firebase'

/**
 * Isolated Firestore write for analytics events. Kept apart from the tracker so
 * the tracker stays trivially testable and both the Firestore SDK and the
 * session-scoped edge geo lookup sit behind the lazy dynamic-import boundary.
 */
export async function writeAnalyticsEvent(
  data: Record<string, unknown>,
): Promise<void> {
  if (!isFirebaseConfigured || !db) return

  const geo = await resolveSessionEdgeGeo()
  const enriched: Record<string, unknown> = { ...data }
  if (geo) {
    if (geo.country) enriched.country = geo.country
    if (geo.countryCode) enriched.countryCode = geo.countryCode
    if (geo.region) enriched.region = geo.region
    if (geo.regionCode) enriched.regionCode = geo.regionCode
    if (geo.city) enriched.city = geo.city
  }

  await addDoc(collection(db, 'analytics'), {
    ...enriched,
    createdAt: serverTimestamp(),
  })
}
