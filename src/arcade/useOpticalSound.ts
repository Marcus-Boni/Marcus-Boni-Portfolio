import { useEffect, useRef, useState } from 'react'
import type { OpticKind } from './optics'

export type OpticalSoundEvent =
  | { kind: 'rotate'; optic: OpticKind; stage: number; blocked: boolean; litCount: number; portalHit: boolean }
  | { kind: 'solved'; stage: number; optimal: boolean }
  | { kind: 'hint' }
  | { kind: 'undo' }
  | { kind: 'tool' }

/**
 * Zero-asset procedural Web Audio optical foley & harmonic synthesizer.
 * Strictly opt-in (off until the visitor enables Sound).
 */
export function useOpticalSound() {
  const [enabled, setEnabled] = useState(false)
  const contextRef = useRef<AudioContext | null>(null)
  const noiseBufferRef = useRef<AudioBuffer | null>(null)

  useEffect(
    () => () => {
      void contextRef.current?.close()
    },
    [],
  )

  function getAudio(): AudioContext | null {
    try {
      const audio = (contextRef.current ??= new AudioContext())
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
      if (!noiseBufferRef.current) {
        const len = Math.floor(audio.sampleRate * 0.035)
        const buf = audio.createBuffer(1, len, audio.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24))
        }
        noiseBufferRef.current = buf
      }
      return audio
    } catch {
      return null
    }
  }

  function mechanicalDetent(audio: AudioContext, pitchHz: number, gainPeak: number) {
    const now = audio.currentTime
    // 1. Tactile aperture-ring click via bandpass-filtered noise burst.
    if (noiseBufferRef.current) {
      const src = audio.createBufferSource()
      src.buffer = noiseBufferRef.current
      const filter = audio.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2600, now)
      filter.Q.setValueAtTime(3.2, now)
      const g = audio.createGain()
      g.gain.setValueAtTime(gainPeak * 0.75, now)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028)
      src.connect(filter).connect(g).connect(audio.destination)
      src.onended = () => {
        src.disconnect()
        filter.disconnect()
        g.disconnect()
      }
      src.start(now)
    }

    // 2. Crisp harmonic body ping.
    const osc = audio.createOscillator()
    const g = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(pitchHz, now)
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.92, now + 0.095)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)
    osc.connect(g).connect(audio.destination)
    osc.onended = () => {
      osc.disconnect()
      g.disconnect()
    }
    osc.start(now)
    osc.stop(now + 0.12)
  }

  function tone(
    audio: AudioContext,
    freq: number,
    delay: number,
    duration: number,
    peak: number,
    type: OscillatorType = 'sine',
  ) {
    const start = audio.currentTime + delay
    const end = start + duration
    const osc = audio.createOscillator()
    const g = audio.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(peak, start + 0.014)
    g.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(g).connect(audio.destination)
    osc.onended = () => {
      osc.disconnect()
      g.disconnect()
    }
    osc.start(start)
    osc.stop(end)
  }

  function trigger(event: OpticalSoundEvent, forcePreview = false) {
    if (!enabled && !forcePreview) return
    const audio = getAudio()
    if (!audio) return

    switch (event.kind) {
      case 'rotate': {
        const root = 220 * 2 ** ((event.stage % 12) / 12)
        if (event.optic === 'splitter') {
          // Crystalline glass chime for semi-silvered beam splitter.
          mechanicalDetent(audio, root * 2, 0.045)
          tone(audio, root * 3, 0.015, 0.16, 0.032, 'sine')
        } else {
          mechanicalDetent(audio, root * 1.5, 0.05)
        }
        if (event.portalHit) {
          tone(audio, root * 2.5, 0.04, 0.2, 0.025, 'sine')
        }
        if (event.litCount > 0) {
          // Subtle harmonic lock interval proportional to locked receivers.
          const interval = event.litCount === 1 ? 1.25 : 1.5
          tone(audio, root * 2 * interval, 0.055, 0.24, 0.036, 'sine')
        } else if (event.blocked) {
          // Damped carbon-baffle thud.
          tone(audio, 118, 0.025, 0.09, 0.038, 'triangle')
        }
        break
      }
      case 'solved': {
        // Warm analog Maj9 bloom in stage key (+ sparkling octave fifth for exact Par).
        const root = 220 * 2 ** ((event.stage % 8) / 12)
        const ratios = event.optimal ? [1, 1.25, 1.5, 2, 3] : [1, 1.25, 1.5, 2]
        ratios.forEach((ratio, idx) => {
          tone(audio, root * ratio, idx * 0.075, 0.56, idx === 0 ? 0.055 : 0.042, 'sine')
        })
        break
      }
      case 'hint': {
        tone(audio, 523.25, 0, 0.18, 0.034, 'sine')
        tone(audio, 659.25, 0.07, 0.22, 0.028, 'sine')
        break
      }
      case 'undo': {
        mechanicalDetent(audio, 290, 0.038)
        break
      }
      case 'tool': {
        mechanicalDetent(audio, 410, 0.032)
        break
      }
    }
  }

  return {
    enabled,
    trigger,
    toggle() {
      if (!enabled) {
        trigger({ kind: 'rotate', optic: 'mirror', stage: 0, blocked: false, litCount: 0, portalHit: false }, true)
      }
      setEnabled((prev) => !prev)
    },
  }
}
