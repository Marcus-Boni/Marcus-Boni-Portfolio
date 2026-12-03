import { useContext, useId, useMemo, useState, type ReactNode } from 'react'

import { BodyContext } from '@/blog/lib/body-context'

import './agent-brief-builder.css'

type ScenarioId = 'ui-motion' | 'signature-motion' | 'gpu-3d' | 'agent-playbook'
type LayerId = 'reference' | 'tokens' | 'motion' | 'states' | 'verify'

const SCENARIOS: readonly ScenarioId[] = [
  'ui-motion',
  'signature-motion',
  'gpu-3d',
  'agent-playbook',
]
const LAYERS: readonly LayerId[] = ['reference', 'tokens', 'motion', 'states', 'verify']

const COPY = {
  pt: {
    title: 'Kit de prompts prontos para qualquer agente de código',
    scenarios: {
      'ui-motion': 'UI & animações',
      'signature-motion': 'Animação de impacto',
      'gpu-3d': '3D & GPU (Three / vGPU)',
      'agent-playbook': 'Guia completo p/ agente',
    },
    layers: {
      reference: 'Referência visual',
      tokens: 'Tokens & DESIGN.md',
      motion: 'Movimento & GPU',
      states: 'Estados & A11y',
      verify: 'Validação real',
    },
    vagueBtn: 'Ver prompt vago',
    fullBtn: 'Prompt completo',
    promptPane: 'Pronto para colar no seu agente de código',
    previewPane: 'O que essa estrutura garante',
    copy: 'Copiar prompt',
    copied: 'Prompt copiado',
    activeCount: (n: number) => `${n}/5 camadas ativas`,
    vagueIntro: {
      'ui-motion':
        'Crie uma interface React bem moderna, bonita e animada com Tailwind e boas micro-interações.',
      'signature-motion':
        'Faça uma landing page com animações incríveis de scroll, tipografia animada e visual tecnológico.',
      'gpu-3d':
        'Crie ou otimize uma cena 3D com Three.js, React Three Fiber e WebGPU para ficar bem fluida e impressionante.',
      'agent-playbook':
        'Melhore o visual e as animações do meu projeto front-end para ficar com cara profissional.',
    },
    headings: {
      'ui-motion': '# Prompt — Interface de produto moderna com animações limpas',
      'signature-motion': '# Prompt — Coreografia de destaque (GSAP + Lenis + Scroll)',
      'gpu-3d': '# Prompt — Cena 3D / Shader GPU (Three.js, R3F ou vGPU)',
      'agent-playbook': '# Playbook agêntico — Construção de UI animada e GPU em produção',
    },
    promptBlocks: {
      'ui-motion': {
        reference:
          '## 1. Referência visual e hierarquia\n- Antes de codar, inspecione o fluxo real do projeto e use padrões de produtos consolidados (Mobbin e Component Gallery) como referência de densidade e clareza.\n- Evite grade simétrica de cards genéricos, sombras difusas decorativas e gradientes em texto.',
        tokens:
          '## 2. Sistema visual e tokens\n- Leia o DESIGN.md / tokens do projeto e use apenas variáveis semânticas (zero hex solto em componente).\n- Garanta contraste WCAG 2.2 AA (≥ 4,5:1 texto, ≥ 3:1 controles) nos temas claro e escuro.',
        motion:
          '## 3. Coreografia funcional (GSAP / Motion)\n- Use `expo.out` (`cubic-bezier(0.16, 1, 0.3, 1)`), transições entre 180–320 ms e stagger curto (35–50 ms).\n- Anime somente `transform`, `opacity` e `clip-path`. Reverter efeitos com `gsap.context()` / `ctx.revert()` ao desmontar.',
        states:
          '## 4. Estados explícitos e acessibilidade\n- Implemente vazio, carregamento, sucesso e erro recuperável sem perder filtros ou texto digitado.\n- Navegação completa por teclado, foco visível, nada exclusivo de hover e suporte real a `prefers-reduced-motion`.',
        verify:
          '## 5. Conferência antes de entregar\n- Rode build, lint e testes; verifique que nenhuma biblioteca pesada inflou a rota principal.\n- Abra no navegador em desktop (1280×800) e celular (375×812), nos dois temas, e corrija qualquer quebra visual.',
      },
      'signature-motion': {
        reference:
          '## 1. Direção de arte e momento protagonista\n- Estude o ritmo editorial em Httpster, Land-book e Awwwards; defina exatamente **um** momento autoral de movimento nesta superfície.\n- Estruture a composição com escala tipográfica contrastante e espaço negativo real, sem poluir cada bloco com efeito diferente.',
        tokens:
          '## 2. Identidade coerente (sem cara de template)\n- Amarre cor, tipografia, bordas finas e ritmo aos tokens da marca (`DESIGN.md`); se for projeto de cliente, extraia paleta e fontes da marca real primeiro.\n- Não copie componentes de coleções (React Bits, Skiper, Componentry, Aceternity, Magic UI) crus: porte o mecanismo para as primitivas e tokens do projeto.',
        motion:
          '## 3. Pipeline de scroll e tipografia cinética\n- Sincronize Lenis (`autoRaf: false`) ao `gsap.ticker` único com `lagSmoothing(0)` e `ScrollTrigger.update`.\n- Use `gsap.matchMedia()` para limitar cenas fixadas (`pin`) às larguras onde fazem sentido e mantenha tudo compositor-only (`transform`, `opacity`, `clip-path`).',
        states:
          '## 4. Movimento reduzido e controle do usuário\n- Sob `prefers-reduced-motion: reduce`, desligue Lenis, parallax e loops contínuos, mantendo o conteúdo imediatamente legível na posição final.\n- Garanta que a rolagem nativa, links âncora e navegação por teclado nunca fiquem presos por scroll-jacking.',
        verify:
          '## 5. Orçamento de quadros e revisão visual\n- Meça frame time (meta ≤ 16,7 ms / 60 FPS) durante rolagem rápida e confirme que loops fora da tela pausam com `IntersectionObserver`.\n- Valide visualmente em desktop, notebook baixo e mobile (375 px) sem overflow horizontal.',
      },
      'gpu-3d': {
        reference:
          '## 1. Contexto técnico e referências de produção\n- Confirme no repositório a stack real (Three.js, React Three Fiber, Drei, OGL ou `@vgpu/core` / WebGPU) antes de propor mudanças.\n- Use referências consolidadas de engenharia: Shopify BFCM Globe (instancing/shaders), That Open Engine (modelos técnicos/workers) e exemplos do vGPU (`vgpu.labs.vercel.dev/examples`).',
        tokens:
          '## 2. Fidelidade visual e integração com tema\n- Preserve coordenadas, seleção individual e legibilidade operacional.\n- Leia cores dos tokens CSS em tempo real para alimentar os uniforms dos shaders (GLSL/WGSL) nos modos claro e escuro — sem hex fixo.',
        motion:
          '## 3. Arquitetura de GPU e prioridades (P0 / P1 / P2)\n- P0: profiling real (`renderer.info`, `r3f-perf`, `Spector.js`), `InstancedMesh` / batching, zero `setState` por quadro, `frameloop="demand"` + `invalidate()`.\n- P1: carregamento dinâmico sob demanda (`import()`), teto adaptativo de DPR (`1×` celular, `1,5×` desktop), LOD/culling, compressão Meshopt/Draco + KTX2 e raycasting seletivo (`three-mesh-bvh`).',
        states:
          '## 4. Fallback, memória e movimento reduzido\n- Valide o pipeline WebGPU antes de assumir o `<canvas>` e forneça fallback automático para WebGL2 ou Canvas 2D quando `navigator.gpu` não existir.\n- Pause fora da tela e em aba oculta, faça `dispose()` completo de geometrias/materiais/buffers e renderize quadro estático em `prefers-reduced-motion`.',
        verify:
          '## 5. Metas e comparativo antes/depois\n- Meça sob condições equivalentes: FPS (meta 60 FPS), frame time p95/p99 (≤ 16,67 ms), draw calls e memória em ciclos de montar/desmontar.\n- Reporte apenas medições reais; não invente números e documente trade-offs.',
      },
      'agent-playbook': {
        reference:
          '## 1. Atue como engenheiro de design e front-end sênior\n- Antes de alterar qualquer tela, inspecione o repositório (`package.json`, tokens, `DESIGN.md`, componentes e bundler) e levante referências visuais concretas (Mobbin, Component Gallery, Httpster, Awwwards ou site da marca).\n- Não entregue UI genérica de IA: cada decisão de layout, tipografia e movimento precisa servir à tarefa real do usuário.',
        tokens:
          '## 2. Crie ou respeite o contrato visual do repositório\n- Centralize cores, fontes, espaçamentos e contraste WCAG 2.2 AA em tokens semânticos (`light-dark()` quando houver dois temas).\n- Se usar bibliotecas/registros de referência (shadcn/ui, React Bits, Skiper, Componentry, mapcn, Spline), estude o padrão e vista 100% nos tokens do projeto.',
        motion:
          '## 3. Aplique uma ferramenta por função e respeite o frame budget\n- GSAP/ScrollTrigger para coreografia e scroll, Motion para estado React, Lenis no mesmo ticker para rolagem suave, Three.js/R3F ou `@vgpu/core` (WGSL) apenas sob demanda quando GPU/3D fizer sentido.\n- Curva `expo.out`, compositor-only (`transform`, `opacity`, `clip-path`), teto de DPR, pausa fora da viewport e zero `setState` por frame.',
        states:
          '## 4. Endureça estados, acessibilidade e fallback\n- Cubra vazio, carregamento, sucesso e erro recuperável; garanta teclado completo, foco visível, zero dependência exclusiva de hover, `prefers-reduced-motion` e fallback sem WebGPU.\n- Faça limpeza rigorosa (`ctx.revert()`, `dispose()`, remoção de observers) na desmontagem.',
        verify:
          '## 5. Entregue em fatias verificadas no navegador real\n- Trabalhe de forma incremental: baseline → plano priorizado → mudanças pequenas → testes/lint/build (conferindo impacto no bundle).\n- Inspecione o resultado renderizado no navegador (desktop + mobile 375 px + claro/escuro), corrija o que os olhos encontrarem e só então conclua.',
      },
    },
    specimen: {
      'ui-motion': {
        slopTitle: 'Dashboard Pro 2.0',
        craftedTitle: 'Painel operacional · UI limpa',
        slopMeta: 'Animado',
        craftedMeta: 'expo.out · 240 ms · AA',
        stat1Label: 'Pipeline',
        stat1Slop: 'height + bounce',
        stat1Crafted: 'Compositor only',
        stat2Label: 'Interação',
        stat2Slop: 'Sem estados',
        stat2Crafted: 'Teclado + erro OK',
      },
      'signature-motion': {
        slopTitle: 'Hero Animado',
        craftedTitle: 'Coreografia autoral · Scroll',
        slopMeta: 'Parallax em tudo',
        craftedMeta: 'GSAP + Lenis · 1 ticker',
        stat1Label: 'Foco visual',
        stat1Slop: '6 efeitos competindo',
        stat1Crafted: '1 momento protagonista',
        stat2Label: 'Mobile & A11y',
        stat2Slop: 'Scroll preso',
        stat2Crafted: 'matchMedia + reduced',
      },
      'gpu-3d': {
        slopTitle: '3D Viewer Canvas',
        craftedTitle: 'Cena 3D / GPU · 60 FPS',
        slopMeta: 'WebGL bruto',
        craftedMeta: 'Instanced / @vgpu/core',
        stat1Label: 'Draw calls / Carga',
        stat1Slop: 'Carrega na home',
        stat1Crafted: 'Lazy + DPR 1,5×',
        stat2Label: 'Frame time p95',
        stat2Slop: 'Sem medição',
        stat2Crafted: '≤ 16,7 ms + fallback',
      },
      'agent-playbook': {
        slopTitle: 'Prompt solto',
        craftedTitle: 'Handoff completo p/ agente',
        slopMeta: 'Resultado genérico',
        craftedMeta: 'Qualquer agente de código',
        stat1Label: 'Fluxo do agente',
        stat1Slop: 'Adivinha e cola',
        stat1Crafted: 'Baseline → fatias → QA',
        stat2Label: 'Critério de pronto',
        stat2Slop: 'Compilou',
        stat2Crafted: 'Build + browser + A11y',
      },
      states: {
        ready: 'Referência + escopo',
        keyboard: 'Teclado + foco AA',
        reduced: 'Reduced motion',
        fallback: 'Fallback + dispose',
      },
      gates: {
        reference: 'Referência',
        tokens: 'Contraste AA',
        motion: '≤ 16,7 ms',
        states: 'Estados + A11y',
        verify: 'Verificado no browser',
      },
    },
    hint: 'Escolha o cenário que você quer construir (UI, animação de impacto, 3D/GPU ou o guia inteiro), ajuste as camadas se quiser e clique em "Copiar prompt" para jogar direto no seu agente.',
  },
  en: {
    title: 'Copy-ready prompt kit for any coding agent',
    scenarios: {
      'ui-motion': 'UI & micro-motion',
      'signature-motion': 'Signature hero motion',
      'gpu-3d': '3D & GPU (Three / vGPU)',
      'agent-playbook': 'Full guide for agent',
    },
    layers: {
      reference: 'Visual reference',
      tokens: 'Tokens & DESIGN.md',
      motion: 'Motion & GPU',
      states: 'States & A11y',
      verify: 'Browser verification',
    },
    vagueBtn: 'Show vague prompt',
    fullBtn: 'Full prompt',
    promptPane: 'Ready to paste into your coding agent',
    previewPane: 'What this brief enforces',
    copy: 'Copy prompt',
    copied: 'Prompt copied',
    activeCount: (n: number) => `${n}/5 layers active`,
    vagueIntro: {
      'ui-motion':
        'Build a super modern, polished animated React UI with Tailwind and nice micro-interactions.',
      'signature-motion':
        'Create a landing page with amazing scroll animations, kinetic typography and a high-tech look.',
      'gpu-3d':
        'Build or optimize a 3D scene with Three.js, React Three Fiber and WebGPU so it looks impressive and smooth.',
      'agent-playbook':
        'Upgrade the visual polish and animations across my front-end project so it looks professional.',
    },
    headings: {
      'ui-motion': '# Prompt — Modern product UI with clean motion',
      'signature-motion': '# Prompt — Signature hero & scroll choreography (GSAP + Lenis)',
      'gpu-3d': '# Prompt — 3D scene / GPU shader (Three.js, R3F or vGPU)',
      'agent-playbook': '# Agentic playbook — Production-grade animated & GPU UI',
    },
    promptBlocks: {
      'ui-motion': {
        reference:
          '## 1. Visual reference and hierarchy\n- Inspect the real product flow first and anchor layout density on shipped products (Mobbin and Component Gallery).\n- Avoid generic symmetric card grids, decorative soft shadows and gradient text.',
        tokens:
          '## 2. Visual system and tokens\n- Read DESIGN.md and repository tokens; use semantic variables only (zero raw hex values in components).\n- Hold WCAG 2.2 AA contrast (≥ 4.5:1 body text, ≥ 3:1 controls) in both dark and light schemes.',
        motion:
          '## 3. Functional choreography (GSAP / Motion)\n- Default to `expo.out` (`cubic-bezier(0.16, 1, 0.3, 1)`), 180–320 ms transitions and tight 35–50 ms staggers.\n- Animate compositor-only properties (`transform`, `opacity`, `clip-path`). Scope and revert effects via `gsap.context()` / `ctx.revert()`.',
        states:
          '## 4. Explicit states and accessibility\n- Cover empty, loading, success and recoverable error states without wiping user filters or input.\n- Full keyboard path, visible focus, nothing hover-only and a clean `prefers-reduced-motion` path.',
        verify:
          '## 5. Verification before shipping\n- Run build, lint and tests; verify no heavy dependency crept into the main entry chunks.\n- Check the rendered result in a real browser at 1280×800 and 375×812 in both themes.',
      },
      'signature-motion': {
        reference:
          '## 1. Art direction and one focal moment\n- Study editorial pacing on Httpster, Land-book and Awwwards; commit to **one** authored motion moment on this surface.\n- Lead with strong typographic scale and whitespace instead of putting a different effect on every card.',
        tokens:
          '## 2. Cohesive identity (never a collage)\n- Bind color, typography, hairline borders and rhythm strictly to brand tokens (`DESIGN.md`); for client work, extract the real brand palette first.\n- Treat component libraries (React Bits, Skiper, Componentry, Aceternity, Magic UI) as reference patterns — port the mechanism into local tokens.',
        motion:
          '## 3. Scroll pipeline and kinetic typography\n- Sync Lenis (`autoRaf: false`) to GSAP\'s single `ticker` with `lagSmoothing(0)` and `ScrollTrigger.update`.\n- Gate pinned sections with `gsap.matchMedia()` so mobile stays clean, and stick to compositor-only properties.',
        states:
          '## 4. Reduced motion and user control\n- Under `prefers-reduced-motion: reduce`, disable Lenis, parallax and continuous loops so content lands immediately in its final legible state.\n- Never hijack native scrollbar behavior, anchor links or keyboard scrolling.',
        verify:
          '## 5. Frame budget and visual pass\n- Measure frame times during rapid scrolling (target ≤ 16.7 ms / 60 FPS) and pause off-screen loops via `IntersectionObserver`.\n- Visually check desktop, short laptop viewports and 375 px mobile with zero horizontal overflow.',
      },
      'gpu-3d': {
        reference:
          '## 1. Technical context and production benchmarks\n- Inspect the repo first to confirm exact Three.js, React Three Fiber, Drei, OGL or `@vgpu/core` versions before proposing edits.\n- Ground decisions in real benchmarks: Shopify BFCM Globe (instancing/shaders), That Open Engine (fragments/workers) and vGPU examples (`vgpu.labs.vercel.dev/examples`).',
        tokens:
          '## 2. Visual fidelity and live theme uniforms\n- Preserve coordinates, individual picking and operational legibility.\n- Read live CSS theme tokens to drive GLSL/WGSL shader uniforms across dark and light modes — zero hardcoded hexes.',
        motion:
          '## 3. Prioritized GPU architecture (P0 / P1 / P2)\n- P0: real profiling (`renderer.info`, `r3f-perf`, `Spector.js`), `InstancedMesh` / batching, zero `setState` per frame, `frameloop="demand"` + `invalidate()`.\n- P1: lazy dynamic `import()` near viewport, adaptive DPR cap (`1×` mobile, `1.5×` desktop), LOD/culling, Meshopt/Draco + KTX2 compression and selective BVH raycasting (`three-mesh-bvh`).',
        states:
          '## 4. Fallback, memory hygiene and reduced motion\n- Validate the WebGPU pipeline before claiming the `<canvas>` context and fall back automatically to WebGL2 or Canvas 2D when `navigator.gpu` is absent.\n- Pause off-screen and in hidden tabs, call `dispose()` cleanly on unmount and render a crisp static frame under `prefers-reduced-motion`.',
        verify:
          '## 5. Targets and before/after evidence\n- Measure under identical conditions: FPS (60 FPS target), p95/p99 frame time (≤ 16.67 ms), draw calls and memory across mount/unmount cycles.\n- Report real measurements only; never fabricate numbers and document trade-offs.',
      },
      'agent-playbook': {
        reference:
          '## 1. Work as a senior design engineer\n- Before editing UI, inspect the repo (`package.json`, tokens, `DESIGN.md`, components and bundler) and gather concrete visual references (Mobbin, Component Gallery, Httpster, Awwwards or brand site).\n- Reject generic AI defaults: every layout, type and motion choice must serve the real task.',
        tokens:
          '## 2. Follow or establish the visual contract\n- Keep colors, typography, spacing and WCAG 2.2 AA contrast in semantic tokens (`light-dark()` for dual-theme apps).\n- When drawing inspiration from registries (shadcn/ui, React Bits, Skiper, Componentry, mapcn, Spline), study the pattern and dress it 100% in project tokens.',
        motion:
          '## 3. One motion tool per job, strict frame budget\n- GSAP/ScrollTrigger for timelines and scroll, Motion for React state, Lenis on one ticker for smooth scroll, Three.js/R3F or `@vgpu/core` (WGSL) loaded lazily only when GPU/3D earns its cost.\n- `expo.out` easing, compositor-only properties, DPR caps, off-screen pause and zero per-frame `setState`.',
        states:
          '## 4. Harden states, accessibility and fallbacks\n- Ship empty, loading, success and recoverable error states; ensure full keyboard support, visible focus, nothing hover-only, `prefers-reduced-motion` and non-WebGPU fallbacks.\n- Clean up everything (`ctx.revert()`, `dispose()`, disconnect observers) on unmount.',
        verify:
          '## 5. Deliver in browser-verified slices\n- Work incrementally: baseline → prioritized plan → small slices → tests/lint/build (checking bundle chunks).\n- Visually inspect the rendered app in a browser (desktop + 375 px mobile + dark/light), fix what your eyes catch, then ship.',
      },
    },
    specimen: {
      'ui-motion': {
        slopTitle: 'Dashboard Pro 2.0',
        craftedTitle: 'Product panel · Crisp UI',
        slopMeta: 'Animated',
        craftedMeta: 'expo.out · 240 ms · AA',
        stat1Label: 'Pipeline',
        stat1Slop: 'height + bounce',
        stat1Crafted: 'Compositor only',
        stat2Label: 'Interaction',
        stat2Slop: 'Missing states',
        stat2Crafted: 'Keyboard + error OK',
      },
      'signature-motion': {
        slopTitle: 'Animated Hero',
        craftedTitle: 'Authored scroll choreography',
        slopMeta: 'Parallax everywhere',
        craftedMeta: 'GSAP + Lenis · 1 ticker',
        stat1Label: 'Visual focus',
        stat1Slop: '6 competing effects',
        stat1Crafted: '1 signature moment',
        stat2Label: 'Mobile & A11y',
        stat2Slop: 'Hijacked scroll',
        stat2Crafted: 'matchMedia + reduced',
      },
      'gpu-3d': {
        slopTitle: '3D Viewer Canvas',
        craftedTitle: '3D / GPU scene · 60 FPS',
        slopMeta: 'Raw WebGL',
        craftedMeta: 'Instanced / @vgpu/core',
        stat1Label: 'Draw calls / Load',
        stat1Slop: 'Blocks home load',
        stat1Crafted: 'Lazy + DPR 1.5×',
        stat2Label: 'Frame time p95',
        stat2Slop: 'Unmeasured',
        stat2Crafted: '≤ 16.7 ms + fallback',
      },
      'agent-playbook': {
        slopTitle: 'Loose prompt',
        craftedTitle: 'Complete agentic playbook',
        slopMeta: 'Generic output',
        craftedMeta: 'Any coding agent',
        stat1Label: 'Agent workflow',
        stat1Slop: 'Guesses and pastes',
        stat1Crafted: 'Baseline → slices → QA',
        stat2Label: 'Definition of done',
        stat2Slop: 'It compiled',
        stat2Crafted: 'Build + browser + A11y',
      },
      states: {
        ready: 'Reference + scope',
        keyboard: 'Keyboard + AA focus',
        reduced: 'Reduced motion',
        fallback: 'Fallback + dispose',
      },
      gates: {
        reference: 'Reference',
        tokens: 'AA contrast',
        motion: '≤ 16.7 ms',
        states: 'States + A11y',
        verify: 'Browser verified',
      },
    },
    hint: 'Pick the scenario you want to build (product UI, hero motion, 3D/GPU or the full playbook), toggle layers if needed and click "Copy prompt" to drop it straight into your coding agent.',
  },
} as const

export function AgentBriefBuilder({ children }: { children?: ReactNode }) {
  const { lang, margin } = useContext(BodyContext)
  const t = COPY[lang]
  const titleId = useId()
  const captionId = useId()

  const [scenario, setScenario] = useState<ScenarioId>('agent-playbook')
  const [active, setActive] = useState<Record<LayerId, boolean>>({
    reference: true,
    tokens: true,
    motion: true,
    states: true,
    verify: true,
  })
  const [copied, setCopied] = useState(false)

  const activeCount = LAYERS.filter((id) => active[id]).length

  const assembledPrompt = useMemo(() => {
    const blocks = t.promptBlocks[scenario]
    const chosen = LAYERS.filter((id) => active[id]).map((id) => blocks[id])
    if (chosen.length === 0) return t.vagueIntro[scenario]
    return [t.headings[scenario], ...chosen].join('\n\n')
  }, [scenario, active, t])

  const toggleLayer = (id: LayerId) => {
    setActive((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const setAll = (value: boolean) => {
    setActive({
      reference: value,
      tokens: value,
      motion: value,
      states: value,
      verify: value,
    })
  }

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(assembledPrompt)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const specimen = t.specimen[scenario]
  const isSlop = activeCount <= 1

  return (
    <figure
      className="agent-brief"
      data-wide={margin ? 'true' : 'false'}
      aria-labelledby={titleId}
      aria-describedby={children ? captionId : undefined}
    >
      <div className="agent-brief__frame">
        <div className="agent-brief__header">
          <span id={titleId} className="agent-brief__title">
            {t.title}
          </span>
          <div className="agent-brief__tabs" role="tablist" aria-label={t.title}>
            {SCENARIOS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={scenario === id}
                className="agent-brief__tab"
                onClick={() => setScenario(id)}
              >
                {t.scenarios[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="agent-brief__layers-bar">
          <div className="agent-brief__layers">
            {LAYERS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={active[id]}
                className="agent-brief__layer"
                onClick={() => toggleLayer(id)}
              >
                <span className="agent-brief__layer-mark" aria-hidden="true">
                  {active[id] ? '✓' : ''}
                </span>
                <span>{t.layers[id]}</span>
              </button>
            ))}
          </div>
          <div className="agent-brief__quick">
            <button
              type="button"
              className="agent-brief__preset-btn"
              onClick={() => setAll(false)}
            >
              {t.vagueBtn}
            </button>
            <button
              type="button"
              className="agent-brief__preset-btn"
              onClick={() => setAll(true)}
            >
              {t.fullBtn}
            </button>
          </div>
        </div>

        <div className="agent-brief__split">
          <div className="agent-brief__prompt-pane">
            <div className="agent-brief__pane-bar">
              <span>{t.promptPane}</span>
              <button type="button" className="agent-brief__copy-btn" onClick={copyPrompt}>
                {copied ? t.copied : t.copy}
              </button>
            </div>
            <pre className="agent-brief__code" tabIndex={0}>
              <code>{assembledPrompt}</code>
            </pre>
          </div>

          <div className="agent-brief__preview-pane">
            <div className="agent-brief__pane-bar">
              <span>{t.previewPane}</span>
              <span>{t.activeCount(activeCount)}</span>
            </div>

            <div className="agent-brief__specimen-wrap">
              <div className="agent-brief__specimen" data-slop={isSlop}>
                <div className="agent-brief__specimen-top">
                  <span className="agent-brief__specimen-heading">
                    {active.reference && active.tokens
                      ? specimen.craftedTitle
                      : specimen.slopTitle}
                  </span>
                  <span className="agent-brief__specimen-meta">
                    {active.reference ? specimen.craftedMeta : specimen.slopMeta}
                  </span>
                </div>

                <div className="agent-brief__specimen-grid">
                  <div className="agent-brief__specimen-stat">
                    <span className="agent-brief__specimen-stat-k">
                      {specimen.stat1Label}
                    </span>
                    <span className="agent-brief__specimen-stat-v">
                      {active.tokens && active.reference
                        ? specimen.stat1Crafted
                        : specimen.stat1Slop}
                    </span>
                  </div>
                  <div className="agent-brief__specimen-stat">
                    <span className="agent-brief__specimen-stat-k">
                      {specimen.stat2Label}
                    </span>
                    <span className="agent-brief__specimen-stat-v">
                      {active.motion && active.verify
                        ? specimen.stat2Crafted
                        : specimen.stat2Slop}
                    </span>
                  </div>
                </div>

                <div className="agent-brief__specimen-bar" aria-hidden="true">
                  <div
                    className="agent-brief__specimen-bar-fill"
                    style={{ transform: `scaleX(${Math.max(0.12, activeCount / 5)})` }}
                  />
                </div>

                <div className="agent-brief__specimen-states">
                  <span className="agent-brief__state-pill" data-on={active.reference}>
                    {t.specimen.states.ready}
                  </span>
                  <span className="agent-brief__state-pill" data-on={active.states}>
                    {t.specimen.states.keyboard}
                  </span>
                  <span
                    className="agent-brief__state-pill"
                    data-on={active.motion && active.states}
                  >
                    {t.specimen.states.reduced}
                  </span>
                  <span
                    className="agent-brief__state-pill"
                    data-on={active.states && active.verify}
                  >
                    {t.specimen.states.fallback}
                  </span>
                </div>
              </div>
            </div>

            <div className="agent-brief__gates">
              {LAYERS.map((id) => (
                <span key={id} className="agent-brief__gate" data-pass={active[id]}>
                  {active[id] ? '✓' : '○'} {t.specimen.gates[id]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <figcaption id={captionId} className="agent-brief__caption">
        {children}
        <span className="agent-brief__caption-hint">{t.hint}</span>
      </figcaption>
    </figure>
  )
}
