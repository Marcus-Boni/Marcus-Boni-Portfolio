/**
 * Bespoke Signal & Ink DevTools signature for curious engineers & recruiters.
 * Keeps zero dependency weight and exposes `window.lumen()` in the console.
 */
declare global {
  interface Window {
    lumen?: () => void
  }
}

export function registerConsoleEasterEgg(): void {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return

  window.lumen = () => {
    window.location.assign('/arcade')
  }

  try {
    const prism = [
      '      /\\',
      '  ───/  \\───►   L Ú M E N .',
      '    /____\\      Interactive Optical Bench',
    ].join('\n')

    console.info(
      `%c${prism}\n%cCurious engineer? Follow the signal → %c/arcade%c  (or run %clumen()%c)`,
      'color:#ff4d17;font-family:monospace;font-size:12px;line-height:1.45',
      'color:#b5afa4;font-family:monospace;font-size:11px',
      'color:#ece7df;font-family:monospace;font-size:11px;font-weight:bold',
      'color:#7a7368;font-family:monospace;font-size:11px',
      'color:#ff4d17;font-family:monospace;font-size:11px;font-weight:bold',
      'color:#7a7368;font-family:monospace;font-size:11px',
    )
  } catch {
    /* Console unavailable */
  }
}
