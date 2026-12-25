import { useRef, useState, type FormEvent, type ReactNode } from 'react'

import { Envelope } from '@/components/contact/Envelope'
import { useDictation } from '@/components/contact/useDictation'
import { Written } from '@/components/contact/Written'
import { Button } from '@/components/ui/button'
import { useSiteContent } from '@/content/SiteContentContext'
import { useLanguage } from '@/i18n/LanguageContext'
import { getAnalyticsContext, trackEvent } from '@/lib/analytics'
import { isFirebaseConfigured } from '@/lib/firebase-config'
import { blankLetter, completeEmail, letterText, mailto, signatureFrom, type Letter } from '@/lib/letter'
import { cn } from '@/lib/utils'

type Status = 'idle' | 'sending' | 'error' | 'missing'

const paper = 'scheme-light bg-ink text-bone'
const body = 'font-display text-[1.375rem] leading-snug sm:text-2xl'
// The rule is all that draws a blank, so it is `smoke`, not `line` (4:1).
const blank =
  'w-full border-b border-smoke bg-transparent text-bone transition-colors duration-200 placeholder:text-smoke hover:border-bone-dim focus:border-ember focus:outline-none user-invalid:border-ember autofill:shadow-[inset_0_0_0_99px_var(--color-ink)] autofill:[-webkit-text-fill-color:var(--color-bone)]'

/** Stable, so it runs when the outcome appears and not on every render. */
const takeFocus = (node: HTMLElement | null) => node?.focus({ preventScroll: true })

/** The page of the letter: what is written and, below it, who writes. */
function Page({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-col gap-5 p-6 sm:p-8">{children}</div>
}

/**
 * The message, as the letter it will be. The choices beside it write its
 * sentences; the only thing it needs typed is an address, which the browser
 * usually fills and which signs the letter too. Anything more can be written
 * or spoken. Sent, the sheet folds into an envelope.
 *
 * It is paper in both themes: `scheme-light` makes every token under it
 * resolve to its light value.
 */
export function LetterSheet({ letter, onChange, onMissing }: {
  letter: Letter
  onChange: (change: Partial<Letter>) => void
  /** Sent with nothing chosen or written: the choices should take the focus. */
  onMissing: () => void
}) {
  const { t, locale } = useLanguage()
  const c = t.contact
  const { content: { profile } } = useSiteContent()
  const sheetRef = useRef<HTMLFormElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [sent, setSent] = useState<{ letter: Letter; height: number } | null>(null)
  const voice = useDictation(locale, (note) => onChange({ note: note.slice(0, 4000) }))
  const listening = voice.state === 'listening'

  const { topic, timing, note, email } = letter
  const name = letter.name ?? signatureFrom(email)
  const text = letterText(letter, c)
  const offers = completeEmail(email)
  // choosing again, with the envelope on show, starts another letter
  const envelope = sent && !topic && !timing ? sent : null

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (status === 'sending') return
    voice.stop()
    if (!text) {
      setStatus('missing')
      onMissing()
      return
    }
    setStatus('sending')
    try {
      // Firestore would hold the letter and wait, with the button turning
      if (!navigator.onLine) throw new Error('offline')
      const { referrerHost, country } = getAnalyticsContext()
      const { submitMessage } = await import('@/lib/messages')
      const ok = await submitMessage({ name, email, message: text, locale, referrerHost, country })
      if (!ok) throw new Error('not accepted')
      trackEvent('contact_submit')
      setSent({ letter: { ...letter, name }, height: sheetRef.current?.offsetHeight ?? 520 })
      setStatus('idle')
      onChange(blankLetter)
    } catch {
      // What was written stays: a failed send must not cost a rewrite.
      setStatus('error')
    }
  }

  return (
    <div className="relative">
      {envelope ? (
        <div className="relative">
          <div className="scheme-light">
            <Envelope height={envelope.height} from={envelope.letter.email} to={profile.name} place={profile.locationShort}>
              <Page>
                <p className={body}>{c.letter.greeting}</p>
                <p className={cn(body, 'whitespace-pre-line')}>{letterText(envelope.letter, c)}</p>
                <p className="mt-auto text-base">{envelope.letter.email}</p>
                <p className="font-display text-3xl italic">{envelope.letter.name}</p>
              </Page>
            </Envelope>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            {/* the button that had the focus is gone: the outcome takes it, and is read */}
            <p ref={takeFocus} tabIndex={-1} className="text-base text-bone outline-none">{c.letter.sentTo(envelope.letter.email)}</p>
            <button type="button" onClick={() => setSent(null)}
              className="min-h-11 cursor-pointer text-sm text-bone-dim underline underline-offset-4 transition-colors hover:text-ember">
              {c.letter.again}
            </button>
          </div>
        </div>
      ) : (
        <form ref={sheetRef} onSubmit={onSubmit} aria-label={c.letter.subject}
          className={cn(paper, 'min-h-[32rem] border border-line shadow-2xl shadow-black/30 transition-transform duration-500 ease-out-expo focus-within:rotate-0 lg:rotate-[1.2deg] motion-reduce:transition-none')}>
          <Page>
            <div className={cn(body, 'flex flex-col gap-3')}>
              <p>{c.letter.greeting}</p>
              <p aria-live="polite" className="min-h-[2.75em]">
                {topic || timing ? (
                  <>
                    {topic && <Written mode="ink" text={c.what.options[topic].line} />}
                    {topic && timing && ' '}
                    {timing && <Written mode="ink" text={c.when.options[timing].line} />}
                  </>
                ) : <span className="text-smoke">{c.letter.blank}</span>}
              </p>
            </div>

            <div className="relative">
              <textarea name="message" aria-label={c.form.message} rows={2} maxLength={4000}
                placeholder={listening ? c.letter.listening : c.letter.note}
                value={note}
                onChange={(event) => onChange({ note: event.currentTarget.value })}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }}
                className={cn(blank, 'field-sizing-content max-h-56 min-h-20 resize-none py-2 text-base leading-relaxed', voice.supported && 'pr-14')} />
              {voice.supported && (
                <button type="button" aria-pressed={listening}
                  aria-label={listening ? c.letter.stop : c.letter.speak}
                  onClick={() => voice.toggle(note)}
                  className={cn(
                    'absolute top-1 right-0 grid size-11 cursor-pointer place-items-center rounded-full border transition-[background-color,color,border-color,scale] duration-200 active:scale-95',
                    listening ? 'border-ember bg-ember text-ink' : 'border-smoke text-bone hover:border-ember hover:text-ember',
                  )}>
                  {listening ? (
                    <span className="flex h-4 items-center gap-0.5" aria-hidden="true">
                      {[0, 1, 2, 3].map((bar) => <span key={bar} className="voice-bar h-full w-0.5 bg-current" style={{ animationDelay: `${bar * -0.23}s` }} />)}
                    </span>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-[1.6]" strokeLinecap="round">
                      <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
                    </svg>
                  )}
                </button>
              )}
              {voice.state !== 'idle' && (
                <p role="status" className="mt-2 text-sm text-bone-dim">
                  {listening ? c.letter.transcribed : c.letter.denied}
                </p>
              )}
            </div>

            <div className="mt-auto">
              <label className="block">
                <span className="text-sm text-bone-dim">{c.letter.reply}</span>
                <input type="email" name="email" autoComplete="email" inputMode="email" spellCheck={false}
                  autoCapitalize="none" required maxLength={200} pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                  value={email} onChange={(event) => onChange({ email: event.currentTarget.value })}
                  className={cn(blank, 'min-h-11 text-lg')} />
              </label>
              <div className="flex min-h-11 flex-wrap items-center gap-x-4">
                {offers.map((offer) => (
                  <button key={offer} type="button" onClick={() => onChange({ email: offer })}
                    className="min-h-11 cursor-pointer text-sm text-bone-dim transition-colors hover:text-ember">
                    <span className="sr-only">{offer.split('@')[0]}</span>@{offer.split('@')[1]}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="text-sm text-bone-dim">{c.letter.sign}</span>
                <input type="text" name="name" autoComplete="name" required maxLength={120}
                  value={name} onChange={(event) => onChange({ name: event.currentTarget.value })}
                  className={cn(blank, 'min-h-12 font-display text-3xl italic')} />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {isFirebaseConfigured && (
                <Button type="submit" size="pill" variant="ember" disabled={status === 'sending'} className="rounded-full">
                  {status === 'sending' ? c.form.sending : c.letter.send}
                </Button>
              )}
              <a href={mailto(profile.email, letter, c)}
                className="inline-flex min-h-11 items-center text-sm text-bone-dim underline underline-offset-4 transition-colors hover:text-ember">
                {c.letter.ownMail}
              </a>
            </div>
            <p role="alert" className="text-sm text-ember empty:hidden">
              {status === 'error' && c.form.error}
              {status === 'missing' && !text && c.letter.missing}
            </p>
          </Page>
        </form>
      )}
    </div>
  )
}
