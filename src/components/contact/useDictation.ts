import { useEffect, useRef, useState } from 'react'

import type { Locale } from '@/i18n/translations'
import { getSpeechRecognition, type Recognition } from '@/lib/speech'

/**
 * Speaking instead of typing. What is heard is handed over as it is heard,
 * after whatever was already written, so it can be read and corrected in the
 * same field. The browser does the transcribing; only the text is ours.
 */
export function useDictation(locale: Locale, onText: (text: string) => void) {
  const current = useRef<Recognition | null>(null)
  const [state, setState] = useState<'idle' | 'listening' | 'denied'>('idle')
  const supported = getSpeechRecognition() !== null

  useEffect(() => () => {
    if (current.current) current.current.onresult = null
    current.current?.stop()
  }, [])

  const toggle = (written: string) => {
    if (current.current) {
      current.current.stop()
      return
    }
    const Recognition = getSpeechRecognition()
    if (!Recognition) return
    const recognition = new Recognition()
    recognition.lang = locale === 'pt' ? 'pt-BR' : 'en-US'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = ({ results }) => {
      const heard = Array.from(results, (result) => result[0].transcript).join('').trim()
      onText([written.trim(), heard].filter(Boolean).join(' '))
    }
    let failed = false
    recognition.onerror = ({ error }) => { failed = error !== 'no-speech' && error !== 'aborted' }
    recognition.onend = () => {
      current.current = null
      setState(failed ? 'denied' : 'idle')
    }
    try {
      recognition.start()
      current.current = recognition
      setState('listening')
    } catch {
      setState('denied')
    }
  }

  return { supported, state, toggle, stop: () => current.current?.stop() }
}
