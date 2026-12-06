import displayFont from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?inline'
import fontLicense from '@fontsource/instrument-serif/LICENSE?raw'
import { levels, traceBeam, type Cell, type Level, type Orientation } from './optics'

type Locale = 'pt' | 'en'
export type PrintPaper = 'dark' | 'light'
type Solutions = readonly (readonly Orientation[])[]

const two = (n: number) => String(n).padStart(2, '0')
const position = ({ row, col }: Cell) => `translate(${col} ${row})`

const words = {
  pt: {
    title: 'Atlas de luz',
    first: 'Atlas de',
    last: 'luz',
    studies: 'Estudos de percurso',
    stage: 'Circuito',
    route: 'Trajetória final',
    turns: 'giros',
    turn: 'giro',
    reflections: 'Reflexões',
    distance: 'Extensão',
    cells: 'células',
    received: 'Sinal recebido',
    author: 'Óptica interativa',
    signature: 'Registro completo · 08 circuitos',
  },
  en: {
    title: 'Atlas of light',
    first: 'Atlas of',
    last: 'light',
    studies: 'Path studies',
    stage: 'Circuit',
    route: 'Final trajectory',
    turns: 'turns',
    turn: 'turn',
    reflections: 'Reflections',
    distance: 'Distance',
    cells: 'cells',
    received: 'Signal received',
    author: 'Interactive optics',
    signature: 'Complete record · 08 circuits',
  },
}

function drawCircuit(level: Level, solution: readonly Orientation[], index: number) {
  if (
    solution.length !== level.optics.length ||
    solution.some((value) => value !== '/' && value !== '\\')
  ) {
    throw new Error('Invalid mirror configuration')
  }
  const trace = traceBeam(level, solution)
  if (trace.outcome !== 'target') throw new Error('The signal has not reached every receiver')

  const litSet = new Set(trace.litOptics)

  const rays = trace.paths
    .map((branch, bIdx) => {
      const points = branch.map(({ row, col }) => `${col},${row}`).join(' ')
      return `<polyline points="${points}" id="ray-${index}-${bIdx}" stroke-linejoin="round" stroke-linecap="round" stroke="var(--beam)" stroke-width=".18" opacity=".13"/>
        <polyline points="${points}" stroke-linejoin="round" stroke-linecap="round" stroke="var(--beam)" stroke-width=".058"/>
        <polyline points="${points}" stroke-linejoin="round" stroke-linecap="round" stroke="var(--hot)" stroke-width=".017"/>`
    })
    .join('')

  const portals = level.portals
    .map(
      (portal) =>
        `<line x1="${portal.a.col}" y1="${portal.a.row}" x2="${portal.b.col}" y2="${portal.b.row}" stroke="var(--beam)" stroke-width=".016" stroke-dasharray=".08 .08" opacity=".45"/>
         <use href="#portal" transform="${position(portal.a)}"/>
         <use href="#portal" transform="${position(portal.b)}"/>`,
    )
    .join('')

  const matrix = level.optics
    .map((optic, i) => {
      const illuminated = litSet.has(i)
      const angle = solution[i] === '/' ? -45 : 45
      if (optic.kind === 'splitter') {
        return `<g transform="${position(optic)} rotate(${angle})">
          <use href="#splitter-mount"/>
          <path d="M-.2 -.02h.4v.04h-.4z" fill="var(--dichroic)" opacity=".9"/>
          <path d="M-.2 0h.4" stroke="var(--white)" stroke-width=".018"/>
          ${illuminated ? '<circle r=".04" fill="var(--hot)"/>' : ''}
        </g>`
      }
      return `<g transform="${position(optic)} rotate(${angle})">
        <use href="#mount"/>
        <path d="M-.21 -.025h.42v.05h-.42z" fill="var(--metal)"/>
        <path d="M-.21 -.027h.42" stroke="var(--white)" stroke-width=".022"/>
        ${illuminated ? '<circle r=".035" fill="var(--hot)"/>' : ''}
      </g>`
    })
    .join('')

  const blocks = level.blockers
    .map((block) => `<use href="#stop" transform="${position(block)}"/>`)
    .join('')

  const receivers = level.targets
    .map((target) => `<use href="#receiver" transform="${position(target)}"/>`)
    .join('')

  const rotation = { right: 0, down: 90, left: 180, up: -90 }[level.emitter.direction]
  const markup = `<g id="map-${index}" fill="none">
    <rect x="-.5" y="-.5" width="${level.cols}" height="${level.rows}" fill="url(#lattice)" stroke="var(--edge)" stroke-width=".014"/>
    ${portals}${rays}${matrix}${blocks}
    <use href="#source" transform="${position(level.emitter)} rotate(${rotation})"/>
    ${receivers}
  </g>`

  return { markup, reflections: trace.reflections, length: Math.round(trace.pathLength) }
}

const hardware = `<pattern id="lattice" x="-.5" y="-.5" width="1" height="1" patternUnits="userSpaceOnUse">
    <rect width="1" height="1" fill="var(--plate)"/><path d="M0 1V0h1" fill="none" stroke="var(--edge)" stroke-width=".012"/>
    <path d="M.23 .25h.04m.46 0h.04m-.54 .5h.04m.46 0h.04" stroke="var(--etch)" stroke-width=".012"/>
    <circle cx=".5" cy=".5" r=".022" stroke="var(--etch)" stroke-width=".009" fill="var(--back)"/>
  </pattern>
  <pattern id="hatch" width=".074" height=".074" patternUnits="userSpaceOnUse"><path d="M-.02 .02l.04-.04M0 .074l.074-.074m-.02 .095l.04-.04" stroke="var(--fine)" stroke-width=".014"/></pattern>
  <g id="mount"><circle r=".265" fill="var(--back)" stroke="var(--metal)" stroke-width=".015"/><circle r=".21" fill="var(--plate)" stroke="var(--etch)" stroke-width=".022"/><path d="M0-.26v.05m0 .42v.05m-.26-.26h.05m.42 0h.05" stroke="var(--fine)" stroke-width=".018"/></g>
  <g id="splitter-mount"><polygon points="-.13,-.26 .13,-.26 .26,-.13 .26,.13 .13,.26 -.13,.26 -.26,.13 -.26,-.13" fill="var(--back)" stroke="var(--dichroic)" stroke-width=".018"/><circle r=".19" fill="var(--plate)" stroke="var(--etch)" stroke-width=".016"/></g>
  <g id="portal"><circle r=".23" fill="var(--back)" stroke="var(--metal)" stroke-width=".018"/><circle r=".14" fill="var(--plate)" stroke="var(--beam)" stroke-width=".022"/><circle r=".045" fill="var(--hot)"/></g>
  <g id="stop"><rect x="-.19" y="-.19" width=".38" height=".38" fill="var(--back)" stroke="var(--metal)" stroke-width=".018"/><rect x="-.145" y="-.145" width=".29" height=".29" fill="url(#hatch)"/></g>
  <g id="source"><path d="M-.29-.14h.31l.075.07h.14v.14H.095L.02.14h-.31Z" fill="var(--back)" stroke="var(--metal)" stroke-width=".023"/>
    <path d="M-.23-.095v.19m.07-.19v.19m.07-.19v.19" stroke="var(--fine)" stroke-width=".02"/><path d="M.22-.105v.21" stroke="var(--beam)" stroke-width=".048"/></g>
  <g id="receiver"><circle r=".28" fill="var(--back)" stroke="var(--metal)" stroke-width=".022"/><circle r=".204" stroke="var(--beam)" stroke-width=".027"/>
    <circle r=".117" stroke="var(--beam)" stroke-width=".019"/><circle r=".046" fill="var(--hot)"/><path d="M0-.34v.105m0 .47v.105m-.34-.34h.105m.47 0h.105" stroke="var(--metal)" stroke-width=".02"/></g>`

function machine(level: Level, index: number) {
  const right = level.cols - 0.5
  const bottom = level.rows - 0.5
  const project = (x: number, y: number, z = 0) => `${x - 0.81 * y},${0.37 * x + 0.52 * y + z}`
  const leftFace = [
    [-0.5, bottom],
    [right, bottom],
    [right, bottom, 0.14],
    [-0.5, bottom, 0.14],
  ]
  const rightFace = [
    [right, bottom],
    [right, -0.5],
    [right, -0.5, 0.14],
    [right, bottom, 0.14],
  ]
  const faces = [leftFace, rightFace]
    .map(
      (face, i) =>
        `<polygon points="${face.map(([x, y, z]) => project(x, y, z)).join(' ')}" fill="${i ? 'var(--side)' : 'var(--edge)'}" stroke="var(--etch)" stroke-width=".008"/>`,
    )
    .join('')
  const letters = Array.from(
    { length: level.cols },
    (_, i) => `<text x="${i}" y="-.68">${String.fromCharCode(65 + i)}</text>`,
  ).join('')
  const numbers = Array.from(
    { length: level.rows },
    (_, i) => `<text x="-.72" y="${i + 0.045}">${i + 1}</text>`,
  ).join('')
  return `<symbol id="bench" viewBox="-4.8 -1.15 11.2 6.1">
    ${faces}<g transform="matrix(1 .37 -.81 .52 0 0)"><use href="#map-${index}"/>
      <g font-size=".16" class="mono muted" text-anchor="middle">${letters}${numbers}</g></g>
  </symbol>`
}

function printStyle(paper: PrintPaper) {
  const darkVars =
    '--back:#0e0d0b;--plate:#1c1b18;--side:#25231f;--edge:#36332d;--etch:#59554d;--fine:#a29c90;--metal:#c9c3b6;--white:#f2eee4;--muted:#b5afa4;--beam:#ff5520;--hot:#ffbd73;--dichroic:#82dce7;color-scheme:dark'
  const lightVars =
    '--back:#f1ede5;--plate:#e5dfd4;--side:#cdc6b8;--edge:#b5ada0;--etch:#898174;--fine:#524c42;--metal:#3c372f;--white:#14120f;--muted:#4d473f;--beam:#c23005;--hot:#8b2003;--dichroic:#2b7a85;color-scheme:light'
  const chosen = paper === 'light' ? lightVars : darkVars

  return `@font-face{font-family:Instrument;src:url("${displayFont}") format("woff2");font-weight:400}
    :root{${chosen};width:100%;height:100vh;display:block;background:var(--back)}
    text{fill:var(--white)}.muted{fill:var(--muted)}.accent{fill:var(--beam)}.mono{font-family:'Courier New',monospace}.serif{font-family:Instrument,Georgia,serif;font-weight:400}.rule{stroke:var(--edge)}.narrow{display:none}
    @media screen and (max-aspect-ratio:1/1){.wide{display:none}.narrow{display:inline}}
    @page{size:A4 landscape;margin:0}
    @media print{:root{${lightVars};height:100vh;print-color-adjust:exact}.wide{display:inline}.narrow{display:none}}`
}

export function buildSignalPrint(
  locale: Locale,
  scores: readonly number[],
  solutions: Solutions,
  paper: PrintPaper = 'dark',
): string {
  if (
    solutions.length !== levels.length ||
    scores.length !== levels.length ||
    scores.some((score, i) => !Number.isSafeInteger(score) || score < levels[i].par)
  ) {
    throw new Error('A completed run is required to print')
  }
  const t = words[locale]
  const circuits = levels.map((level, i) => drawCircuit(level, solutions[i], i))
  const last = levels.length - 1
  const final = circuits[last]
  const total = scores.reduce((sum, score) => sum + score, 0)
  const totalReflections = circuits.reduce((sum, c) => sum + c.reflections, 0)
  const moves = (value: number) => `${value} ${value === 1 ? t.turn : t.turns}`
  const description =
    locale === 'pt'
      ? `Trajetórias dos ${levels.length} sinais recebidos em ${moves(total)}.`
      : `Paths of the ${levels.length} signals received in ${moves(total)}.`

  const title = (size: number) =>
    `<text class="serif" font-size="${size}" letter-spacing="-3">${t.first} <tspan>${t.last}</tspan><tspan class="accent">.</tspan></text>`
  const stamp = `<g id="stamp"><path d="M0 23 13 0h7L7 23zm13 0L26 0h3L16 23z" fill="var(--beam)"/><text x="44" y="20" class="mono" font-size="20" letter-spacing="2.5">LÚMEN</text></g>`
  const stat = (label: string, value: string, y: number) =>
    `<g transform="translate(0 ${y})"><path d="M0 0h330" class="rule"/><text y="31" class="mono muted" font-size="16">${label}</text><text x="330" y="31" class="mono" text-anchor="end" font-size="19">${value}</text></g>`
  const summary = `<g id="summary">${stat(t.turns.toUpperCase(), two(total), 0)}${stat(t.reflections.toUpperCase(), two(totalReflections), 50)}${stat(t.distance.toUpperCase(), `${final.length} ${t.cells}`, 100)}</g>`

  const study = (i: number, width: number, height: number) => {
    const level = levels[i]
    const labelSize = width < 165 ? 11 : 13
    return `<path d="M0 0h${width}" class="rule"/><text y="21" class="mono muted" font-size="${labelSize}">${t.stage} ${two(i + 1)}</text>
      <text x="${width}" y="21" text-anchor="end" class="mono" font-size="${labelSize}">${moves(scores[i])}</text>
      <svg y="32" width="${width}" height="${height - 32}" viewBox="-.65 -.65 ${level.cols + 0.3} ${level.rows + 0.3}"><use href="#map-${i}"/></svg>`
  }

  // 7 study miniatures (01..07) across a single crisp wide row on desktop, 2-col grid on portrait.
  const studyIndices = levels.slice(0, last).map((_, i) => i)
  const wideStudies = studyIndices
    .map((i) => {
      const colW = 174
      const gap = 18.3
      return `<g transform="translate(${56 + i * (colW + gap)} 607)">${study(i, colW, 166)}</g>`
    })
    .join('')

  const narrowStudies = studyIndices
    .slice(0, 6)
    .map(
      (i) =>
        `<g transform="translate(${22 + (i % 2) * 194} ${618 + Math.floor(i / 2) * 80})">${study(i, 181, 74)}</g>`,
    )
    .join('')

  const readout = `<text class="mono accent" font-size="15">${two(last + 1)}</text><text x="39" class="mono" font-size="15">${t.route.toUpperCase()}</text>`
  const wide = `<svg class="wide" width="100%" height="100%" viewBox="0 0 1440 850">
    <use href="#stamp" x="56" y="38"/><text x="1384" y="58" text-anchor="end" class="mono muted" font-size="15">MARCUS BONI</text>
    <path d="M56 82h1328" class="rule"/>
    <g transform="translate(53 218)">${title(104)}</g>
    <text x="58" y="260" class="serif muted" font-size="29">${t.signature}</text>
    <g transform="translate(58 341)"><use href="#summary"/></g>
    <g transform="translate(555 124)">${readout}</g>
    <text x="1384" y="124" text-anchor="end" class="mono muted" font-size="15">${moves(scores[last])}</text>
    <use href="#bench" x="524" y="132" width="876" height="386"/>
    <text x="1384" y="530" class="mono accent" text-anchor="end" font-size="14">${t.received.toUpperCase()}  ●</text>
    <path d="M56 548h1328" class="rule"/><text x="56" y="590" class="serif" font-size="38">${t.studies}</text>
    ${wideStudies}
    <path d="M56 796h1328" class="rule"/><text x="56" y="826" class="mono muted" font-size="14">marcusboni.com.br/arcade</text>
    <text x="1384" y="826" class="mono muted" text-anchor="end" font-size="14">${t.author}</text>
  </svg>`

  const narrow = `<svg class="narrow" width="100%" height="100%" viewBox="0 0 420 904">
    <use href="#stamp" x="22" y="22"/><text x="398" y="42" text-anchor="end" class="mono muted" font-size="12">MARCUS BONI</text><path d="M22 63h376" class="rule"/>
    <g transform="translate(19 140)">${title(72)}</g>
    <text x="23" y="169" class="serif muted" font-size="22">${t.signature}</text>
    <g transform="translate(22 215)">${readout}</g><text x="398" y="215" text-anchor="end" class="mono muted" font-size="14">${moves(scores[last])}</text>
    <use href="#bench" x="7" y="230" width="406" height="208"/>
    <g transform="translate(22 463) scale(1.135 .78)"><use href="#summary"/></g>
    <text x="22" y="602" class="serif" font-size="28">${t.studies}</text>
    ${narrowStudies}
    <path d="M22 866h376" class="rule"/><text x="22" y="891" class="mono muted" font-size="12">marcusboni.com.br/arcade</text>
    <text x="398" y="891" text-anchor="end" class="mono accent" font-size="12">${t.received}</text>
  </svg>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="850" xml:lang="${locale === 'pt' ? 'pt-BR' : 'en'}" role="img" aria-labelledby="title desc">
    <title id="title">${t.title} — Marcus Boni</title><desc id="desc">${description}</desc>
    <metadata><![CDATA[${fontLicense}]]></metadata><style><![CDATA[${printStyle(paper)}]]></style>
    <defs>${hardware}${circuits.map((c) => c.markup).join('')}${machine(levels[last], last)}${stamp}${summary}</defs>
    <rect width="100%" height="100%" fill="var(--back)"/>${wide}${narrow}
  </svg>`
}

export function downloadSignalPrint(
  locale: Locale,
  scores: readonly number[],
  solutions: Solutions,
  paper: PrintPaper = 'dark',
): void {
  const svg = buildSignalPrint(locale, scores, solutions, paper)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download =
    locale === 'pt' ? 'marcus-boni-atlas-de-luz.svg' : 'marcus-boni-atlas-of-light.svg'
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export async function downloadSignalPng(
  locale: Locale,
  scores: readonly number[],
  solutions: Solutions,
  paper: PrintPaper = 'dark',
): Promise<void> {
  const svg = buildSignalPrint(locale, scores, solutions, paper)
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('Could not rasterize SVG'))
      img.src = blobUrl
    })
    const canvas = document.createElement('canvas')
    canvas.width = 2880
    canvas.height = 1700
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D unavailable')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png', 1),
    )
    if (!pngBlob) throw new Error('PNG encoding failed')
    const pngUrl = URL.createObjectURL(pngBlob)
    const link = document.createElement('a')
    link.href = pngUrl
    link.download =
      locale === 'pt' ? 'marcus-boni-atlas-de-luz.png' : 'marcus-boni-atlas-of-light.png'
    document.body.appendChild(link)
    try {
      link.click()
    } finally {
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000)
    }
  } finally {
    URL.revokeObjectURL(blobUrl)
  }
}
