import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { useConfirm } from '@/admin/components/overlays'
import { useToast } from '@/admin/components/toast'
import {
  AdminButton,
  Badge,
  Banner,
  ButtonLink,
  Card,
  CopyButton,
  Field,
  SectionHeader,
  Select,
  SkeletonRows,
  TextInput,
  focusRing,
} from '@/admin/components/ui'
import {
  deleteShortLink,
  saveShortLink,
  subscribeShortLinks,
} from '@/admin/services/shortlinks'
import type { PostMeta } from '@/blog/types'
import { translations, type Locale } from '@/i18n/translations'
import { isFirebaseConfigured } from '@/lib/firebase'
import {
  SHORT_LINK_PRESETS,
  buildShortLinkDestination,
  buildShortUrl,
  isAllowedShortLinkTarget,
  normalizeShortLinkSlug,
  validateShortLinkDraft,
  type ShortLinkPreset,
  type ShortLinkRecord,
} from '@/lib/shortlinks'
import { cn } from '@/lib/utils'
import { isBilingual } from '../../../netlify/lib/blog-locale'

interface StaticTargetOption {
  value: string
  labelKey: keyof (typeof translations)['pt']['shortLinks']['targets']
}

const STATIC_TARGETS: readonly StaticTargetOption[] = [
  { value: '/', labelKey: 'home' },
  { value: '/blog', labelKey: 'blogPt' },
  { value: '/en/blog', labelKey: 'blogEn' },
  { value: '/ask', labelKey: 'askPt' },
  { value: '/en/ask', labelKey: 'askEn' },
  { value: '/about', labelKey: 'about' },
  { value: '/contact', labelKey: 'contact' },
  { value: '/kit/front-end', labelKey: 'kitPt' },
  { value: '/en/kit/front-end', labelKey: 'kitEn' },
]

/**
 * First-party short-link manager (`/r/:slug`) and UTM builder inside
 * `/admin/analytics` (`Origens & UTM`).
 *
 * Follows Signal & Ink tokens (zero hardcoded hex) and pulls all copy from
 * `src/i18n/translations.tsx` (`pt` and `en`).
 */
export function ShortLinksCard({
  posts = [],
  locale = 'pt',
}: {
  posts?: readonly PostMeta[]
  locale?: Locale
}) {
  const copy = translations[locale].shortLinks
  const toast = useToast()
  const confirm = useConfirm()

  const [links, setLinks] = useState<ShortLinkRecord[] | null>(
    isFirebaseConfigured ? null : [],
  )
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null)

  const [slug, setSlug] = useState('linkedin')
  const [targetPath, setTargetPath] = useState('/')
  const [utmSource, setUtmSource] = useState('linkedin')
  const [utmMedium, setUtmMedium] = useState('profile')
  const [utmCampaign, setUtmCampaign] = useState('portfolio')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    return subscribeShortLinks(
      (records) => {
        setLinks(records)
        setLoadError(null)
      },
      () => {
        setLoadError(copy.list.loadError)
        setLinks((prev) => prev ?? [])
      },
    )
  }, [copy.list.loadError])

  const postTargets = useMemo(() => {
    const out: { value: string; label: string }[] = []
    for (const post of posts) {
      if (post.status !== 'published' && post.status !== 'unlisted') continue
      const ptPath = `/blog/${post.slug}`
      if (isAllowedShortLinkTarget(ptPath)) {
        out.push({ value: ptPath, label: `${ptPath} — ${post.title}` })
      }
      if (isBilingual(post)) {
        const enPath = `/en/blog/${post.slug}`
        if (isAllowedShortLinkTarget(enPath)) {
          const enTitle = post.locales?.en?.title || post.title
          out.push({ value: enPath, label: `${enPath} — ${enTitle}` })
        }
      }
    }
    return out
  }, [posts])

  const hasSelectedTargetInOptions = useMemo(() => {
    if (STATIC_TARGETS.some((opt) => opt.value === targetPath)) return true
    return postTargets.some((opt) => opt.value === targetPath)
  }, [targetPath, postTargets])

  const existingRecord = useMemo(
    () => (links ?? []).find((item) => item.slug === slug.trim()) ?? null,
    [links, slug],
  )

  const errors = useMemo(
    () =>
      validateShortLinkDraft({
        slug,
        targetPath,
        utmSource,
        utmMedium,
        utmCampaign,
      }),
    [slug, targetPath, utmSource, utmMedium, utmCampaign],
  )

  const isValid = Object.keys(errors).length === 0
  const showErrors = submitted

  const shortUrl = useMemo(() => buildShortUrl(slug.trim() || 'slug'), [slug])
  const longUtmUrl = useMemo(
    () =>
      buildShortLinkDestination({
        targetPath: isAllowedShortLinkTarget(targetPath) ? targetPath : '/',
        utmSource: utmSource.trim().toLowerCase(),
        utmMedium: utmMedium.trim().toLowerCase(),
        utmCampaign: utmCampaign.trim().toLowerCase(),
      }),
    [targetPath, utmSource, utmMedium, utmCampaign],
  )

  const applyPreset = (preset: ShortLinkPreset) => {
    setSlug(preset.slug)
    setTargetPath(preset.targetPath)
    setUtmSource(preset.utmSource)
    setUtmMedium(preset.utmMedium)
    setUtmCampaign(preset.utmCampaign)
    setSubmitted(false)
  }

  const loadForEdit = (record: ShortLinkRecord) => {
    setSlug(record.slug)
    setTargetPath(record.targetPath)
    setUtmSource(record.utmSource)
    setUtmMedium(record.utmMedium)
    setUtmCampaign(record.utmCampaign)
    setSubmitted(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    if (!isValid) return

    setSaving(true)
    try {
      const wasExisting = Boolean(existingRecord)
      const saved = await saveShortLink(
        {
          slug,
          targetPath,
          utmSource,
          utmMedium,
          utmCampaign,
        },
        existingRecord?.createdAt,
      )
      if (!isFirebaseConfigured) {
        setLinks((prev) => {
          const rest = (prev ?? []).filter((item) => item.slug !== saved.slug)
          return [saved, ...rest]
        })
      }
      toast.success(
        wasExisting
          ? copy.list.savedUpdated(saved.slug)
          : copy.list.savedCreated(saved.slug),
      )
      setSubmitted(false)
    } catch {
      toast.error(copy.list.saveError)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (record: ShortLinkRecord) => {
    const confirmed = await confirm({
      title: copy.list.deleteTitle(record.slug),
      description: copy.list.deleteDescription(record.slug),
      confirmLabel: copy.list.deleteConfirm,
      tone: 'danger',
    })
    if (!confirmed) return

    setDeletingSlug(record.slug)
    try {
      await deleteShortLink(record.slug)
      if (!isFirebaseConfigured) {
        setLinks((prev) => (prev ?? []).filter((item) => item.slug !== record.slug))
      }
      toast.info(copy.list.deletedSuccess(record.slug))
    } catch {
      toast.error(copy.list.deleteError)
    } finally {
      setDeletingSlug(null)
    }
  }

  const activeLinks = links ?? []

  return (
    <Card>
      <SectionHeader
        label={copy.heading}
        hint={copy.hint}
        action={
          links !== null ? (
            <Badge tone={activeLinks.length > 0 ? 'ember' : 'muted'}>
              {copy.list.count(activeLinks.length)}
            </Badge>
          ) : undefined
        }
      />

      {!isFirebaseConfigured && (
        <div className="mb-4">
          <Banner tone="info">{copy.preview.demoBanner}</Banner>
        </div>
      )}

      {loadError && (
        <div className="mb-4">
          <Banner tone="error">{loadError}</Banner>
        </div>
      )}

      {/* ─── Quick portfolio presets ──────────────────────────────── */}
      <div className="mb-5">
        <p className="mb-2 font-mono text-[10px] tracking-[0.2em] text-smoke uppercase">
          {copy.presetsLabel}
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={copy.presetsLabel}>
          {SHORT_LINK_PRESETS.map((preset) => {
            const active =
              slug === preset.slug &&
              utmSource === preset.utmSource &&
              utmMedium === preset.utmMedium
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(preset)}
                className={cn(
                  'border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors',
                  focusRing,
                  active
                    ? 'border-ember bg-ember/10 text-ember'
                    : 'border-line text-smoke hover:border-bone/40 hover:text-bone-dim',
                )}
              >
                {copy.presets[preset.id]}
              </button>
            )
          })}
        </div>
      </div>

      {/* ─── Short link builder form ─────────────────────────────── */}
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field
            label={copy.fields.slug}
            required
            counter={[slug.length, 32]}
            error={showErrors && errors.slug ? copy.fields.slugError : null}
            hint={existingRecord ? copy.fields.slugUpdateHint : copy.fields.slugHint}
          >
            <div className="flex items-stretch">
              <span
                aria-hidden
                className="flex shrink-0 items-center border border-r-0 border-line bg-ink-soft px-2.5 font-mono text-xs text-smoke"
              >
                /r/
              </span>
              <TextInput
                value={slug}
                onChange={(e) => setSlug(normalizeShortLinkSlug(e.target.value))}
                placeholder="linkedin"
                maxLength={32}
                autoComplete="off"
                spellCheck={false}
                invalid={showErrors && Boolean(errors.slug)}
                className="font-mono text-xs"
              />
            </div>
          </Field>

          <Field
            label={copy.fields.target}
            required
            error={showErrors && errors.targetPath ? copy.fields.targetError : null}
          >
            <Select
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
            >
              <optgroup label={copy.fields.targetStaticGroup}>
                {STATIC_TARGETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {copy.targets[opt.labelKey]}
                  </option>
                ))}
              </optgroup>
              {postTargets.length > 0 && (
                <optgroup label={copy.fields.targetPostsGroup}>
                  {postTargets.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {!hasSelectedTargetInOptions && isAllowedShortLinkTarget(targetPath) && (
                <option value={targetPath}>{targetPath}</option>
              )}
            </Select>
          </Field>

          <Field
            label={copy.fields.utmSource}
            required
            error={showErrors && errors.utmSource ? copy.fields.utmSourceError : null}
            hint={copy.fields.utmSourceHint}
          >
            <TextInput
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              maxLength={80}
              invalid={showErrors && Boolean(errors.utmSource)}
            />
          </Field>

          <Field
            label={copy.fields.utmMedium}
            required
            error={showErrors && errors.utmMedium ? copy.fields.utmMediumError : null}
            hint={copy.fields.utmMediumHint}
          >
            <TextInput
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              maxLength={80}
              invalid={showErrors && Boolean(errors.utmMedium)}
            />
          </Field>

          <Field
            label={copy.fields.utmCampaign}
            error={showErrors && errors.utmCampaign ? copy.fields.utmCampaignError : null}
            hint={copy.fields.utmCampaignHint}
          >
            <TextInput
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              maxLength={80}
              invalid={showErrors && Boolean(errors.utmCampaign)}
            />
          </Field>
        </div>

        {/* ─── Primary short-link preview + Save + Secondary long UTM ─── */}
        <div className="mt-5 border border-line bg-ink">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[9px] tracking-[0.22em] text-smoke uppercase">
                {copy.preview.shortLabel}
              </p>
              <code className="mt-1 block font-mono text-sm break-all text-bone">
                {shortUrl}
              </code>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AdminButton
                type="submit"
                variant="solid"
                size="sm"
                loading={saving}
                disabled={saving}
              >
                {existingRecord ? copy.preview.updateAction : copy.preview.createAction}
              </AdminButton>
              {existingRecord && (
                <>
                  <CopyButton
                    value={buildShortUrl(existingRecord.slug)}
                    label={copy.preview.copyShort}
                  />
                  <ButtonLink
                    href={`/r/${existingRecord.slug}`}
                    variant="subtle"
                    size="sm"
                    external
                  >
                    {copy.preview.testLink}
                  </ButtonLink>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-ink-soft/40 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[9px] tracking-[0.2em] text-smoke uppercase">
                {copy.preview.longLabel}
              </p>
              <code className="mt-0.5 block font-mono text-[11px] break-all text-bone-dim">
                {longUtmUrl}
              </code>
            </div>
            <CopyButton value={longUtmUrl} label={copy.preview.copyLong} />
          </div>
        </div>
      </form>

      {/* ─── Saved short links ledger ────────────────────────────── */}
      <div className="mt-6 border-t border-line pt-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-mono text-[10px] tracking-[0.22em] text-smoke uppercase">
            {copy.list.heading}
          </h3>
        </div>

        {links === null ? (
          <SkeletonRows rows={3} height="h-12" />
        ) : activeLinks.length === 0 ? (
          <div className="border border-dashed border-line px-5 py-8 text-center">
            <p className="font-display text-xl text-bone-dim">{copy.list.emptyTitle}</p>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-smoke">
              {copy.list.emptyBody}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line font-mono text-[10px] tracking-[0.2em] text-smoke uppercase">
                  <th className="py-2 pr-4 font-normal">Link</th>
                  <th className="py-2 pr-4 font-normal">{copy.list.destinationCol}</th>
                  <th className="py-2 pr-4 font-normal">{copy.list.utmCol}</th>
                  <th className="py-2 text-right font-normal">{copy.list.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {activeLinks.map((record) => {
                  const canonicalShort = buildShortUrl(record.slug)
                  const isEditingThis = slug.trim() === record.slug
                  return (
                    <tr
                      key={record.slug}
                      className={cn(
                        'text-bone-dim transition-colors',
                        isEditingThis && 'bg-ember/5',
                      )}
                    >
                      <td className="py-3 pr-4 align-middle">
                        <span className="font-mono text-xs text-bone">/r/{record.slug}</span>
                      </td>
                      <td className="py-3 pr-4 align-middle">
                        <Badge tone="neutral">{record.targetPath}</Badge>
                      </td>
                      <td className="py-3 pr-4 align-middle font-mono text-[11px] text-smoke">
                        <span className="text-bone-dim">{record.utmSource}</span>
                        {' / '}
                        <span>{record.utmMedium}</span>
                        {record.utmCampaign && (
                          <span className="text-ember"> · {record.utmCampaign}</span>
                        )}
                      </td>
                      <td className="py-3 align-middle">
                        <div className="flex items-center justify-end gap-1.5">
                          <CopyButton value={canonicalShort} label={copy.list.copyAction} />
                          <ButtonLink
                            href={`/r/${record.slug}`}
                            variant="subtle"
                            size="sm"
                            external
                            title={canonicalShort}
                          >
                            {copy.list.testAction}
                          </ButtonLink>
                          <AdminButton
                            variant="ghost"
                            size="sm"
                            onClick={() => loadForEdit(record)}
                          >
                            {copy.list.editAction}
                          </AdminButton>
                          <AdminButton
                            variant="danger"
                            size="sm"
                            loading={deletingSlug === record.slug}
                            disabled={deletingSlug !== null}
                            onClick={() => void handleDelete(record)}
                          >
                            {copy.list.deleteAction}
                          </AdminButton>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  )
}
