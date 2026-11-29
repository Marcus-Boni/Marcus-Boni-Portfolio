import type { Project, ProjectDemo } from '@/data/profile'

export type DemoProject = Project & { demo: ProjectDemo }

/** Formats whole seconds into crisp M:SS tabular readouts (e.g. 24 -> "0:24"). */
export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

/**
 * Scroll spent per pixel of horizontal travel. Below 1 the gallery outruns the
 * wheel, so the whole track costs less scrolling than it is wide.
 */
export const WORK_TRAVEL_RATIO = 0.7

interface WorkTrackDistanceInput {
  trackWidth: number
  visibleWidth: number
}

export function workTrackDistance({
  trackWidth,
  visibleWidth,
}: WorkTrackDistanceInput): number {
  return Math.max(0, trackWidth - visibleWidth)
}
