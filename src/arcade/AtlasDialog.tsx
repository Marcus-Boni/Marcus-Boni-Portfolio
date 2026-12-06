import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Locale } from '@/i18n/translations'
import { useTheme } from '@/lib/theme'
import { levels } from './optics'
import type { RecordEntry } from './progress'
import type { PrintPaper } from './signalPrint'

interface AtlasDialogProps {
  locale: Locale
  records: RecordEntry[]
  onDismiss: () => void
}

export function AtlasDialog({ locale, records, onDismiss }: AtlasDialogProps) {
  const theme = useTheme()
  const dialog = useRef<HTMLDialogElement>(null)
  const [paper, setPaper] = useState<PrintPaper>(theme)
  const [rendered, setRendered] = useState<{ key: string; url: string } | null>(null)
  const [error, setError] = useState(false)
  const [exportingPng, setExportingPng] = useState(false)
  const [copied, setCopied] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const renderKey = `${locale}:${paper}:${attempt}:${records.map((r) => r.moves).join(',')}`
  const url = rendered?.key === renderKey ? rendered.url : ''

  const pt = locale === 'pt'
  const title = pt ? 'Atlas de luz' : 'Atlas of light'
  const turns = records.reduce((total, record) => total + record.moves, 0)
  const parTotal = levels.reduce((total, level) => total + level.par, 0)
  const optimalCount = records.filter((r, i) => r.moves === levels[i]?.par).length

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.documentElement.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    let disposed = false
    let localUrl = ''
    void import('./signalPrint')
      .then(({ buildSignalPrint }) => {
        if (disposed) return
        const art = buildSignalPrint(
          locale,
          records.map((row) => row.moves),
          records.map((row) => row.mirrors),
          paper,
        )
        localUrl = URL.createObjectURL(new Blob([art], { type: 'image/svg+xml;charset=utf-8' }))
        setError(false)
        setRendered({ key: renderKey, url: localUrl })
      })
      .catch(() => {
        if (!disposed) setError(true)
      })
    return () => {
      disposed = true
      if (localUrl) URL.revokeObjectURL(localUrl)
    }
  }, [locale, records, paper, renderKey])

  async function handlePng() {
    setExportingPng(true)
    try {
      const { downloadSignalPng } = await import('./signalPrint')
      await downloadSignalPng(
        locale,
        records.map((row) => row.moves),
        records.map((row) => row.mirrors),
        paper,
      )
    } finally {
      setExportingPng(false)
    }
  }

  async function handleCopyCard() {
    const summary = [
      pt ? 'LÚMEN · Atlas de Luz Completo' : 'LÚMEN · Complete Atlas of Light',
      `${levels.length}/${levels.length} ${pt ? 'circuitos' : 'circuits'} · ${turns}/${parTotal} ${pt ? 'giros' : 'turns'} · ${optimalCount}/${levels.length} ${pt ? 'ótimos' : 'optimal'}`,
      'marcusboni.com.br/arcade',
    ].join('\n')
    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* Clipboard unavailable */
    }
  }

  return (
    <dialog
      ref={dialog}
      className="lm-gallery"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onDismiss()
      }}
    >
      <div className="lm-gallery-body">
        <header className="lm-gallery-bar">
          <button type="button" autoFocus onClick={onDismiss} className="lm-gallery-back">
            <svg
              aria-hidden="true"
              width="17"
              height="17"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M17 10H3m6-6-6 6 6 6" />
            </svg>
            {pt ? 'Voltar à bancada' : 'Back to bench'}
          </button>

          <div className="lm-gallery-actions">
            <div className="lm-paper-switch" role="group" aria-label={pt ? 'Edição da gravura' : 'Print edition'}>
              <button
                type="button"
                aria-pressed={paper === 'dark'}
                onClick={() => setPaper('dark')}
              >
                {pt ? 'Obsidiana' : 'Obsidian'}
              </button>
              <button
                type="button"
                aria-pressed={paper === 'light'}
                onClick={() => setPaper('light')}
              >
                {pt ? 'Papel' : 'Paper'}
              </button>
            </div>

            <button type="button" className="lm-gallery-btn" onClick={() => void handleCopyCard()}>
              {copied ? (pt ? 'Copiado ✓' : 'Copied ✓') : pt ? 'Copiar registro' : 'Copy record'}
            </button>

            <button
              type="button"
              className="lm-gallery-btn"
              disabled={!url || exportingPng}
              onClick={() => void handlePng()}
            >
              {exportingPng ? 'PNG…' : 'PNG 2×'}
            </button>

            {url && (
              <a
                className="lm-download"
                href={url}
                download={
                  pt ? 'marcus-boni-atlas-de-luz.svg' : 'marcus-boni-atlas-of-light.svg'
                }
              >
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M10 2v10m-4-4 4 4 4-4M3 14v3h14v-3" />
                </svg>
                {pt ? 'Baixar SVG' : 'Download SVG'}
              </a>
            )}
          </div>
        </header>

        <div className="lm-gallery-stage">
          {url ? (
            <img
              className="lm-gallery-art"
              src={url}
              alt={
                pt
                  ? `Atlas dos seus ${levels.length} percursos de luz, com um total de ${turns} giros nos melhores resultados.`
                  : `Atlas of your ${levels.length} light paths, with a combined best score of ${turns} turns.`
              }
            />
          ) : (
            <div className="lm-gallery-wait" role="status">
              {error ? (
                <>
                  <p>{pt ? 'A gravura não carregou.' : 'The print could not load.'}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setError(false)
                      setAttempt(attempt + 1)
                    }}
                  >
                    {pt ? 'Tentar novamente' : 'Try again'}
                  </button>
                </>
              ) : pt ? (
                'Preparando a gravura…'
              ) : (
                'Preparing your print…'
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
}
