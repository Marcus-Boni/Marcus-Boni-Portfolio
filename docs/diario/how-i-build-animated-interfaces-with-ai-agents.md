When someone sees a lively interface — a surface like [Opt News](https://github.com/Marcus-Boni/Opt-news), an agent workflow console like Code Agent, or an interactive 3D scene holding 60 FPS — the first question is almost always which library I installed.

The short answer is that the library is rarely what separates a product-grade interface from generic AI output.[^toolbox] What changes the outcome is the **workflow**: where visual references come from, which motion or GPU layer solves the problem without excess, how performance is budgeted and measured, and most of all **how the engineering brief is handed to coding agents**.

This entry is deliberately different from [my front-end toolbox](/en/blog/caixa-de-ferramentas-front-end) and [what I learned about building a good front end](/en/blog/boas-praticas-de-front-end). Instead of listing links, I gathered the actual method I use to design, choreograph and direct AI agents to build modern, animated, high-craft UIs — complete with **three live interactive demonstrations embedded right inside the article**, obeying the same rules I enforce in production.

:::takeaways
- Generic AI UI almost always starts from a generic prompt (“make it modern and animated”). Concrete visual references raise the ceiling before the first line of code.
- Strong motion feels effortless on repeated use and memorable at one deliberate moment: exponential easing, tight stagger, compositor-only properties and a real `prefers-reduced-motion` path.
- GPU shaders and 3D load on demand with a DPR cap, off-screen pause and automatic fallback — never stalling the main route or bloating the initial bundle.
- Frontier coding LLMs can author WGSL shaders, GSAP timelines and React Three Fiber scenes at a high level when paired with clean repo organization, concrete visual references and a browser-verified handoff.
:::

:::callout{type=tip title="Ready to use in any coding agent"}
Short on time? Use **Copy agent summary**, **Copy Markdown** or **Export .md** at the top of the page to drop this entry straight into any coding agent you use (Claude Code, Codex, Cursor, Windsurf, Copilot or others). Every live lab below also ships its own **Copy prompt** button, and this URL serves clean Markdown directly with `Accept: text/markdown`.
:::

## Steal like a designer before the first prompt

An AI coding agent with no visual direction regresses to the internet's statistical average: soft-shadowed identical cards, purple gradients over dark gray, and sluggish entrance animations firing all at once. Model quality alone does not fix a vague prompt.

Before opening the terminal, I open real shipped products and curated galleries to extract **rhythm, density, contrast and interaction mechanics** — never to blindly clone a layout:

| Reference | What I study there | How I hand it to the agent |
| --- | --- | --- |
| [Mobbin](https://mobbin.com/) | Real end-to-end product flows, empty states, filters and navigation | Capture 2–3 screens of the equivalent flow and spell out the decision hierarchy |
| [Httpster](https://httpster.net/) | Editorial composition, typographic scale and whitespace | Extract title-to-body proportions and margin discipline adapted to the brand |
| [Land-book](https://land-book.com/) | Landing-page pacing by industry and visual storytelling | Define section cadence and name the single authored visual focal point |
| [Component Gallery](https://component.gallery/) | Real anatomy and accessibility across 90+ production design systems | Lock keyboard behavior, focus states and state naming conventions |
| [Awwwards — Three.js](https://www.awwwards.com/websites/three-js/) | The interactive ceiling for WebGL, 3D cameras, shaders and art direction | Isolate one concrete technique (lens, relief, transition) and set its frame budget |

On shipped projects like Opt News and Code Agent — two very different surfaces I built recently — direction came from the domain before picking any animation: visible provenance and reading hierarchy for daily curation in one, operational clarity over sandbox runs and repository budgets in the other. The lesson is not to copy a specific screen, but to let the real product problem drive the layout before opening any motion library.[^firecrawl]

:::callout{type=tip title="Give the agent eyes and constraints"}
Instead of asking for “a futuristic interface”, give the agent three concrete inputs: **a real flow or composition reference**, the repository's **`DESIGN.md`** with semantic tokens, and **explicit bans** (no gradient text, no nested cards, no raw hex colors outside tokens).
:::

## Motion that guides instead of getting in the way

High-craft animation is not putting effects on every element. The rule I follow — and the rule behind this portfolio — is **one authored motion moment per surface**; everything else only explains state change, spatial origin or scroll position.

To keep bundles small and stop libraries from fighting over the same DOM node, I assign one tool per job:

- **[GSAP](https://gsap.com/) + ScrollTrigger** for precise timelines, staggered choreography and scroll-linked stages.
- **[Motion](https://motion.dev/docs)** (formerly Framer Motion) when motion is driven by React state (`AnimatePresence`, shared layout transitions, gestures).
- **[Lenis](https://lenis.dev/)** for smooth scrolling that preserves native scrollbars and `position: sticky`, synced to GSAP's single `ticker`.
- **[Rive](https://rive.app/)** when an interactive illustration or icon needs a real state machine responding to inputs at tiny file sizes.
- **[Lottie](https://lottiefiles.com/)** for short vector micro-animations handed off directly from design.
- **[Theatre.js](https://www.theatrejs.com/)** for sequencing cameras, lights and multi-track 3D scene choreography.
- **[Anime.js](https://animejs.com/documentation/)**, **[PixiJS](https://pixijs.com/)** and **[p5.js](https://p5js.org/)** for framework-free timelines, high-density 2D canvas rendering or generative visuals.

The gap between intentional motion engineering and unguided AI defaults is unmistakable in less than half a second. Try the live lab below: watch the motion travel lane across the top, switch between **Production (`expo.out`)**, **Generic (slow + bounce)** and **Reduced motion**, click the filter tabs to feel the sliding indicator, and enable **0.25× slow** to inspect the curve and stagger. Whenever you want to carry those rules into your own repo, hit **Copy prompt** right in the toolbar.

:::motion-choreography
Live lab comparing three motion contracts on universal UI controls (travel lane, sliding filter indicator and staggered list entrance): compositor-only `expo.out` production profile, sluggish elastic overshoot typical of vague prompts, and immediate transitions for `prefers-reduced-motion`.
:::

Three engineering details account for most of that perceived quality gap on repeated daily use:

1. **Fast exponential settle (`expo.out`).** Entering elements should accelerate immediately and land decisively (`cubic-bezier(0.16, 1, 0.3, 1)`). Linear ramps and bouncy overshoots delay reading and feel exhausting by the third open.
2. **Short duration budgets.** Functional UI transitions stay within 180–320 ms with 35–55 ms staggers. Once a routine interaction crosses 600 ms, the product feels sluggish even at a locked 60 FPS.
3. **Compositor-only properties.** Sticking to `transform`, `opacity` and `clip-path` avoids layout recalculation and keeps the main thread free for input on mid-tier laptops and phones.[^revert]

## When the surface earns a GPU: Three.js, React Three Fiber and vGPU

Not every product needs 3D. On dense operational forms or reading tools, WebGL just burns battery. When an idea genuinely calls for spatial depth, interactive shaders or a tactile focal artifact, choosing the right GPU layer pays off immediately.

I organize that layer in four tiers:

- **[Spline](https://spline.design/)** to prototype and embed interactive 3D scenes quickly when exploring art direction without maintaining a heavy Blender pipeline.
- **[OGL](https://github.com/oframe/ogl)** when all you need is a minimal quad, camera and custom GLSL shader without shipping a full 3D engine.
- **[Three.js](https://threejs.org/) + [React Three Fiber](https://r3f.docs.pmnd.rs/) + [Drei](https://github.com/pmndrs/drei)** (or **[Babylon.js](https://www.babylonjs.com/)** for full-engine requirements) when the app handles glTF models, physically based lighting, picking, section cuts or deep React state binding.
- **[vGPU](https://vgpu.labs.vercel.dev/examples)** (`vercel-labs/vgpu`), Vercel Labs' WebGPU library, when the heart of the experience is **modular WGSL shaders and GPU compute** with clean resource lifecycles and parity between browser rendering and automated tests.

Rather than describing it abstractly, the lab below runs **live inside this post** using `@vgpu/core` compiling WGSL on WebGPU — with an automatic, mathematically matched fallback to WebGL2 (GLSL 300 es) and Canvas 2D whenever `navigator.gpu` is unavailable. Switch shaders, drag across the canvas, toggle the **DPR cap** while watching the real framebuffer size and `p95` frame time, flip the site's light/dark theme, and open **Inspect WGSL** to read the actual shader source.

:::gpu-shader-lab{preset=fluid}
Live GPU shader laboratory featuring three procedural Signal & Ink shaders (`Flow field`, `Gravitational lens` and `3D topography`), lazy-initialized with `@vgpu/core` (WebGPU + WGSL), seamless WebGL2/Canvas 2D fallback, live CSS theme-token uniforms and real measured FPS/p95 telemetry.
:::

What makes this demonstration production-ready is not just the pixels — it is **its lifecycle hygiene**. It adds zero bytes to the home page's four static chunks, only loads the shader engine as it scrolls near the viewport, cancels `requestAnimationFrame` the moment it leaves view or the tab hides, reads live Signal & Ink tokens through `paintColor()` so light and dark themes repaint cleanly without hardcoded hexes, and renders a crisp static frame on demand under `prefers-reduced-motion`.

Walk through the exact `@vgpu/core` initialization pattern below:

::::steps
```ts title="src/blog/lib/gpu-shader-engine.ts" numbers
export async function createWebGpuVgpuEngine(canvas: HTMLCanvasElement) {
  if (!navigator.gpu) return null
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) return null

  const nativeDevice = await adapter.requestDevice()
  const vgpu = await import('@vgpu/core')
  const device = new vgpu.Device(nativeDevice, adapter.info ?? null)
  const format = navigator.gpu.getPreferredCanvasFormat()

  device.pushErrorScope('validation')
  const shader = device.createShader(SIGNAL_INK_WGSL)
  const uniformBuffer = device.createBuffer({
    size: 28 * 4,
    usage: ['uniform', 'copy_dst'],
  })

  const bgl = vgpu.createBindGroupLayout(device, {
    entries: [vgpu.bind.uniform(0, ['fragment'])],
  })
  const layout = vgpu.createPipelineLayout(device, { bindGroups: [bgl] })
  const bindGroup = vgpu.createBindGroup(device, {
    layout: bgl,
    entries: [vgpu.bind.resource(0, uniformBuffer)],
  })

  const pipeline = device.gpu.createRenderPipeline({
    layout,
    vertex: { module: shader.gpu, entryPoint: 'vs_main' },
    fragment: { module: shader.gpu, entryPoint: 'fs_main', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
  })

  if (await device.popErrorScope()) {
    uniformBuffer.dispose()
    shader.dispose()
    device.dispose()
    return null
  }

  const context = canvas.getContext('webgpu')
  if (!context) return null
  context.configure({ device: device.gpu, format, alphaMode: 'opaque' })
  return { device, pipeline, bindGroup, uniformBuffer, context }
}
```

:::step{lines=1-6}
**Honest capability detection.** Before downloading any GPU package, we check `navigator.gpu` and confirm a real adapter exists. Otherwise it returns `null` and falls straight through to WebGL2 or Canvas 2D — visitors never hit a broken black box.
:::

:::step{lines=8-11}
**On-demand import and explicit ownership.** `@vgpu/core` is loaded dynamically only when the lab approaches the viewport. Wrapping the native device in `vgpu.Device` keeps ownership and teardown (`dispose()`) clean.
:::

:::step{lines=13-27}
**WGSL reflection, aligned uniforms and typed bindings.** `device.createShader()` compiles the WGSL via `@vgpu/wgsl`, `uniformBuffer` allocates 112 properly 16-byte-aligned bytes (carrying all four live theme colors), and `bind.uniform` / `bind.resource` strip away repetitive descriptor noise.
:::

:::step{lines=36-45}
**Validate before claiming the canvas context.** Checking `popErrorScope()` *before* calling `canvas.getContext('webgpu')` avoids locking the `<canvas>` to a failed WebGPU context, leaving it free for WebGL2 fallback without remounting the DOM node.
:::
::::

## Premium touches without turning the UI into a collage

Many memorable interfaces do not need a full 3D world — they earn polish from **one well-crafted signature element**: a real interactive map, a tactile control or a sharply choreographed data panel.

Alongside the registries already covered in [my front-end toolbox](/en/blog/caixa-de-ferramentas-front-end) (shadcn/ui, React Bits, Skiper UI, Componentry, KokonutUI, Bklit UI and Animate UI), four tools come up often when elevating a product surface:

- **[mapcn](https://www.mapcn.dev/)** — drop-in MapLibre maps with markers and routes built for React, Tailwind and shadcn, styled to belong inside the product rather than looking like a pasted iframe.
- **[Spline](https://spline.design/)** — fast visual iteration for lighting, glass materials and lightweight interactive 3D props before deciding whether to port to Three.js or a custom shader.
- **[Uiverse](https://uiverse.io/)**, **[Aceternity UI](https://ui.aceternity.com/)** and **[Magic UI](https://magicui.design/)** — great open-source catalogs for studying **how** an interaction, spotlight or micro-control works under the hood.

The rule that prevents visual collage stays simple: **study the mechanism, then dress it exclusively in your own design tokens**. Hardcoded colors become semantic `light-dark()` tokens, typography follows the page hierarchy, decorative halos disappear, and anything competing with the primary task is cut.[^contrast]

## 3D and GPU performance: handoff discipline

A striking scene that drops to 18 FPS on a client's laptop is a bug, not craft. Whenever I optimize heavier 3D applications — such as operational viewers or scenes with hundreds of objects in React Three Fiber and Three.js — I avoid guessing and treat performance as measurable engineering.

The production engineering write-ups that anchor my checklist are public and worth reading before touching a render loop:

- **[Shopify BFCM Globe](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)** — real-world instancing, custom shaders, live data streams and clean R3F architecture.
- **[That Open Engine](https://docs.thatopen.com/)** — engineering-scale 3D models, fragments, Web Workers and individual object picking without freezing the main thread.
- **[Basement Studio on instancing](https://tympanus.net/codrops/2025/07/10/three-js-instances-rendering-multiple-objects-simultaneously/)** — cutting draw calls by sharing geometries and materials cleanly.
- **[Bruno Simon](https://bruno-simon.com/)**, **[Google Model Viewer](https://modelviewer.dev/)**, **[Lusion](https://lusion.co/)** and **[Active Theory](https://activetheory.net/)** — adaptive quality, dynamic resolution scaling, memory hygiene and progressive loading.

When diagnosing and planning optimizations (either solo or delegating to an agent), I stage the work into three priority tiers:

| Priority | Technique | Practical payoff |
| --- | --- | --- |
| **P0** | Profile before editing (`Chrome DevTools`, `renderer.info`, [`r3f-perf`](https://github.com/utsuboco/r3f-perf), [`Spector.js`](https://spector.babylonjs.com/)) | Pinpoints CPU, GPU, React, network or raycasting bottlenecks with evidence |
| **P0** | `InstancedMesh`, batching and shared materials | Slashes draw calls across repeated objects while preserving stable business IDs |
| **P0** | Zero `setState` per frame + `frameloop="demand"` with `invalidate()` | Stops React tree re-renders at 60 Hz and idles the GPU when nothing moves |
| **P1** | LOD, spatial culling, [`glTF Transform`](https://gltf-transform.dev/) (Meshopt/Draco) and KTX2/Basis | Cuts transfer size, VRAM and distant triangles while measuring decode cost |
| **P1** | Adaptive DPR (`1×` mobile, `1.5×` desktop) and [`three-mesh-bvh`](https://github.com/gkjohnson/three-mesh-bvh) | Reduces pixel fill cost on high-DPI screens and accelerates raycasting on dense meshes |
| **P2** | Web Workers and isolated WebGPU POCs (`vGPU` / `WebGPURenderer`) | Moves heavy data work off the main thread and tests GPU gains without rewriting the app |

Every change is measured against explicit, honest targets:

| Metric | Target hypothesis | How to verify |
| --- | --- | --- |
| Navigation frame rate | 60 FPS on reference hardware (30 FPS reduced profile) | Median, **p95 and p99** frame time (≤ 16.67 ms budget) |
| Draw calls in typical scene | ≤ 150 starting ceiling (adjusted to real scene scale) | `renderer.info.render.calls` under identical camera scenarios |
| Idle or off-screen scene | 0 frames rendered with no active motion | `IntersectionObserver`, `visibilitychange` and `frameloop="demand"` |
| Memory across route cycles | No steady growth after mount/unmount cycles | Heap snapshots across 5 navigation cycles |

:::quote{cite="From my 3D performance engineering handoff"}
Do not rebuild the application by default, do not migrate stacks without evidence, and never fabricate a metric you did not measure on the real project.
:::

## How I direct AI agents (and get the most from frontier models)

Advanced coding LLMs — frontier tiers across families like **Claude**, **GPT / Codex** and **Gemini** — have raised the technical ceiling dramatically: they can now write solid WGSL/GLSL shaders, structure React Three Fiber pipelines and build GSAP timelines with clean React teardown. There is little value in pinning a specific version number since models move quickly; what stays durable is **repository organization, concrete visual references and a structured handoff**.

A stronger model amplifies whatever direction you give it. A vague prompt still yields flashy code on minute one and fragile UI on minute ten. When I want organized, production-ready work, I structure the brief into **five layers**:

1. **Concrete visual and engineering references.** Real URLs (Mobbin, Awwwards, Component Gallery, Shopify BFCM) specifying *what to study* in each.
2. **Repository ground truth.** `PRODUCT.md`, `DESIGN.md`, actual CSS tokens, localization conventions and architectural boundaries (such as keeping the home page's static chunks lean).
3. **Specialized design skills.** Skills like [Impeccable](https://impeccable.style/docs/impeccable/), [Taste Skill](https://www.tasteskill.dev/), [emilkowalski/skills](https://github.com/emilkowalski/skills) and [UI Skills](https://www.ui-skills.com/) give the agent concrete design vocabulary, contrast checks and an anti-slop detector.
4. **Motion, GPU and state contracts.** Curves, duration limits, compositor-only rules, `prefers-reduced-motion`, non-WebGPU fallbacks, empty/error states and clean resource disposal (`dispose` / `ctx.revert()`).
5. **Incremental delivery with browser verification.** Inspect and baseline first, ship small isolated slices, run tests/lint/build and **look at the rendered page in a real browser** on desktop and mobile in both themes.

Pick the scenario you need below — **UI & micro-motion**, **Signature hero motion**, **3D & GPU (Three / vGPU)** or the **Full guide for agent** —, toggle layers to compare against a vague prompt, and hit **Copy prompt** to paste straight into any coding agent:

:::agent-brief-builder
Interactive copy-ready prompt kit for coding agents: pick between everyday UI motion, signature hero choreography, 3D/GPU scenes or the full agentic playbook from this article, adjust the five direction layers and copy in one click.
:::

## The pre-ship checklist

Before calling any animated or interactive surface finished — whether hand-written or built alongside an agent — I run the same five checks:

1. **Loading and chunks.** Do heavy animation, Three.js or `vGPU` modules load only when their route or section enters view? Did the main entry stay lean?
2. **Frame budget and pause.** Does `p95` frame time stay under 16.7 ms? Does the loop genuinely stop off-screen and in background tabs?
3. **Both themes and contrast.** Zero raw hexes in components or shaders. Body text ≥ 4.5:1 and controls ≥ 3:1 in both dark and light schemes.
4. **Keyboard and `prefers-reduced-motion`.** Full keyboard path, visible focus rings, nothing hover-only and a complete reduced-motion experience.
5. **Mobile and fallback.** Checked at 375 px width with no horizontal overflow and verified without WebGPU support.

It is that combination — **curated visual taste, GPU and motion discipline, and a clear engineering handoff for capable agents** — that makes an interface feel authored by a careful team rather than assembled from a generic template.

::dossier-ask{q="How does Marcus structure front-end architecture, motion systems and high-craft interfaces with AI agents?" lens="engineer" label="Explore in Dossier"}

[^toolbox]: If you are looking for the direct catalog of eighteen free tools with licenses and install commands, it stays separate in [My front-end toolbox](/en/blog/caixa-de-ferramentas-front-end) and [/en/kit/front-end](/en/kit/front-end).
[^firecrawl]: On client work, before opening any inspiration gallery I run primary-source research on the client's real brand (official site, brand guidelines and Firecrawl extraction) so tokens come from the client's identity rather than guesswork.
[^revert]: In React, every GSAP timeline belongs inside `gsap.context()` (or `useGSAP`) with `ctx.revert()` on unmount. Without cleanup, route transitions leave orphaned tweens and ScrollTriggers fighting over the DOM.
[^contrast]: On this site, `tests/theme.test.ts` automatically computes WCAG AA contrast ratios for every `light-dark()` token pair straight from the stylesheet on every test run.
