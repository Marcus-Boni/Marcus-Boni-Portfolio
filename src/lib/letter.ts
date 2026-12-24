import type { Translation } from '@/i18n/translations'

export const topics = ['ai', 'agent', 'web', 'integration', 'job', 'talk'] as const
export const timings = ['now', 'months', 'open'] as const
export type Topic = (typeof topics)[number]
export type Timing = (typeof timings)[number]

export interface Letter {
  topic: Topic | null
  timing: Timing | null
  note: string
  email: string
  /** `null` until it is typed: the address signs in the meantime. */
  name: string | null
}

export const blankLetter: Letter = { topic: null, timing: null, note: '', email: '', name: null }

const PROVIDERS = ['gmail.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'yahoo.com']
/** Mailboxes that belong to a company, not to a person. */
const SHARED = /^(contato|contact|comercial|hello|ola|info|admin|vendas|sales|rh|hr|jobs|vagas|suporte|support|financeiro|team|time)$/

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/**
 * A first guess at who is writing: `ana.lima@…` signs "Ana Lima", and a shared
 * mailbox signs with its company. It is shown in the letter to be corrected.
 */
export function signatureFrom(email: string): string {
  const [box = '', domain = ''] = email.trim().toLowerCase().split('@')
  const own = domain !== '' && !PROVIDERS.includes(domain) && domain.includes('.')
  const words = (SHARED.test(box) ? (own ? domain.split('.')[0] : '') : box.split('+')[0])
    .split(/[._\-\d]+/).filter((word) => word.length > 1)
  return words.map(capital).join(' ').slice(0, 120)
}

/** Whole addresses to offer while the domain is still being typed. */
export function completeEmail(email: string): string[] {
  const [box, domain, ...rest] = email.trim().split('@')
  if (!box || box.length < 2 || rest.length > 0 || /\s/.test(box)) return []
  return PROVIDERS
    .filter((provider) => provider !== domain && provider.startsWith((domain ?? '').toLowerCase()))
    .slice(0, 3).map((provider) => `${box}@${provider}`)
}

/** What the letter says, without the greeting and the signature. */
export function letterText({ topic, timing, note }: Letter, t: Translation['contact']): string {
  const opening = [topic && t.what.options[topic].line, timing && t.when.options[timing].line]
    .filter(Boolean).join(' ')
  return [opening, note.trim()].filter(Boolean).join('\n\n')
}

/** The same letter, ready to leave from the reader's own mail program. */
export function mailto(to: string, letter: Letter, t: Translation['contact']): string {
  const signature = letter.name ?? signatureFrom(letter.email)
  const body = [t.letter.greeting, letterText(letter, t), signature].filter(Boolean).join('\n\n')
  const subject = letter.topic ? t.what.options[letter.topic].chip : t.letter.subject
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
