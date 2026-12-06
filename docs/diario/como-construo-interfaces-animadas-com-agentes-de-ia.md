Quando alguém vê uma interface viva — um painel como o do [Opt News](https://github.com/Marcus-Boni/Opt-news), uma tela de fluxo de agentes como a do Code Agent ou uma cena interativa em 3D rodando a 60 FPS — a primeira pergunta quase sempre é qual biblioteca eu instalei.

A resposta curta é que a biblioteca quase nunca é o que separa uma interface com cara de produto de uma tela genérica gerada por IA.[^caixa] O que muda o resultado é o **processo**: de onde vêm as referências visuais, qual camada de movimento ou GPU resolve o problema sem exagerar, como o orçamento de performance é medido e, principalmente, **como o pedido é estruturado para o agente de código**.

Este registro é diferente da minha [caixa de ferramentas de front-end](/blog/caixa-de-ferramentas-front-end) e das [boas práticas de UI e UX](/blog/boas-praticas-de-front-end). Em vez de listar endereços, eu juntei o método que uso para construir interfaces animadas, tecnológicas e organizadas com agentes de IA — e coloquei **três demonstrações ao vivo dentro do próprio texto**, rodando com as mesmas regras que eu cobro em produção.

:::takeaways
- Interface genérica de IA quase sempre nasce de prompt genérico (“faça moderno e animado”). Referência visual concreta muda o teto antes da primeira linha de código.
- Movimento bom é invisível no hábito e memorável no momento certo: curva exponencial, escalonamento curto, propriedades só de compositor e caminho real para `prefers-reduced-motion`.
- GPU, shaders e 3D entram sob demanda, com teto de DPR, pausa fora da tela e fallback automático — nunca travando a página principal nem inflando o bundle inicial.
- LLMs mais avançados para código já escrevem WGSL, GSAP e React Three Fiber em nível alto, desde que recebam organização, referências concretas e um handoff verificável no navegador.
:::

:::callout{type=tip title="Para usar direto em qualquer agente de código"}
Sem tempo de ler tudo agora? No topo da página você pode clicar em **Copiar resumo p/ agente**, **Copiar Markdown** ou **Exportar .md** para colar direto no seu agente de código preferido (Claude Code, Codex, Cursor, Windsurf, Copilot ou qualquer outro). Cada laboratório abaixo também traz seu próprio botão **Copiar prompt**, e o link do post responde em Markdown puro com `Accept: text/markdown`.
:::

## Roubar como designer antes do primeiro prompt

Um agente de código sem referência visual recorre à média estatística da internet: cartão arredondado com sombra genérica, gradiente roxo sobre fundo escuro, três colunas idênticas e animações lentas que entram ao mesmo tempo. Não importa quão forte seja o modelo se o pedido for abstrato.

Antes de abrir o terminal, eu abro referências reais — sites e produtos em produção — para extrair **ritmo, densidade, contraste e micro-interações**, não para copiar layout pronto:

| Referência | O que eu observo ali | Como levo para o agente |
| --- | --- | --- |
| [Mobbin](https://mobbin.com/) | Fluxos completos de produtos reais, estados vazios, filtros e navegação | Capturo 2 ou 3 telas do fluxo equivalente e descrevo a hierarquia de decisão |
| [Httpster](https://httpster.net/) | Composição editorial, escala tipográfica e espaço em branco | Extraio proporções entre título, corpo e margem, adaptadas à marca do projeto |
| [Land-book](https://land-book.com/) | Ritmo de landing pages por setor e condução do olhar | Defino quantas dobras existem e qual é o único momento visual protagonista |
| [Component Gallery](https://component.gallery/) | Anatomia e acessibilidade de componentes em 90+ design systems reais | Uso para fixar comportamento de teclado, foco e nomenclatura de estados |
| [Awwwards — Three.js](https://www.awwwards.com/websites/three-js/) | Teto interativo de 3D, shaders, transição de câmera e direção de arte | Isolo uma técnica (ex.: lente, partículas, transição) e defino o orçamento dela |

Em projetos reais como o Opt News e o Code Agent — dois exemplos de superfícies bem diferentes que construí recentemente — a direção veio do domínio antes de escolher qualquer animação: no primeiro, proveniência visível e hierarquia de leitura para curadoria diária; no segundo, clareza operacional sobre execuções em sandbox e custo por repositório. O ponto não é copiar uma tela específica, e sim deixar o problema real ditar o layout antes de abrir qualquer biblioteca.[^firecrawl]

:::callout{type=tip title="Dê olhos e vocabulário ao agente"}
Em vez de pedir “um visual futurista”, entregue ao agente três insumos concretos: **uma referência real de fluxo ou composição**, o **`DESIGN.md` do projeto** com os tokens de cor e tipografia, e **o que explicitamente não fazer** (sem gradiente em texto, sem card aninhado, sem hex fora dos tokens).
:::

## Movimento que orienta, não que atrapalha

Animação de alto nível não é colocar efeito em tudo. A regra que eu sigo — e que também orienta este portfólio — é **um momento autoral de movimento por superfície**; todo o resto serve apenas para explicar mudança de estado, origem espacial ou posição na página.

Quando a tarefa envolve movimento, eu divido o ecossistema por função para evitar duas bibliotecas brigando pelo mesmo elemento:

- **[GSAP](https://gsap.com/) + ScrollTrigger** quando há linha do tempo precisa, coreografia escalonada ou elementos sincronizados à rolagem.
- **[Motion](https://motion.dev/docs)** (antigo Framer Motion) quando a animação nasce do estado do React (`AnimatePresence`, layout compartilhado, gestos).
- **[Lenis](https://lenis.dev/)** quando a página pede rolagem suave mantendo `position: sticky` e a barra nativa sincronizados no mesmo `ticker` do GSAP.
- **[Rive](https://rive.app/)** quando uma ilustração ou ícone interativo precisa de máquina de estados real reagindo a eventos sem pesar como vídeo.
- **[Lottie](https://lottiefiles.com/)** para micro-animações vetoriais curtas exportadas direto do time de design.
- **[Theatre.js](https://www.theatrejs.com/)** para coreografar câmeras, luzes e sequências complexas de cenas 3D em linha do tempo.
- **[Anime.js](https://animejs.com/documentation/)**, **[PixiJS](https://pixijs.com/)** e **[p5.js](https://p5js.org/)** quando o trabalho é 2D puro, canvas de alta densidade ou arte generativa sem framework pesado.

A diferença entre um movimento feito com rigor e o padrão que um agente gera sem critério fica evidente em menos de meio segundo. Experimente abaixo no laboratório ao vivo: observe a barra de deslocamento no topo, alterne entre **Produção (`expo.out`)**, **Genérico (lento + bounce)** e **Movimento reduzido**, clique nos filtros do painel para sentir o indicador deslizante e ligue **0.25× lento** para inspecionar a curva e o escalonamento. Se quiser levar essa regra pronta para o seu projeto, o botão **Copiar prompt** fica na própria barra.

:::motion-choreography
Laboratório ao vivo comparando três contratos de movimento sobre controles universais de interface (barra de deslocamento, filtro com indicador deslizante e entrada de lista): perfil de produção com `expo.out` só no compositor, entrada lenta com overshoot elástico típica de prompt vago, e transição imediata para `prefers-reduced-motion`.
:::

Repare em três detalhes práticos que mudam completamente a sensação ao usar a interface dezenas de vezes por dia:

1. **Curva de saída rápida (`expo.out`).** Elementos que entram na tela devem acelerar rápido e assentar com firmeza (`cubic-bezier(0.16, 1, 0.3, 1)`). Curvas elásticas ou lineares demoram para entregar o conteúdo e cansam na terceira interação.
2. **Orçamento de duração curto.** Transições de UI funcional ficam entre 180 ms e 320 ms, com stagger de 35 ms a 55 ms. Passou de 600 ms num clique frequente, a interface parece lenta — mesmo rodando a 60 FPS.
3. **Somente propriedades de compositor.** `transform`, `opacity` e `clip-path` rodam fora do cálculo de layout. Animar `height`, `top` ou `margin` força reflow a cada quadro e quebra a fluidez em notebooks e celulares intermediários.[^reverter]

## Quando a tela pede GPU: Three.js, React Three Fiber e vGPU

Nem todo produto precisa de 3D. Quando o problema é leitura densa ou formulário operacional, WebGL só consome bateria. Mas quando a ideia pede profundidade real, visualização espacial, shaders interativos ou um ponto focal memorável, a camada certa faz diferença imediata.

Hoje eu enxergo essa camada em quatro degraus:

- **[Spline](https://spline.design/)** para prototipar e embarcar cenas 3D interativas rápido quando o foco é direção de arte sem manter um pipeline complexo de Blender.
- **[OGL](https://github.com/oframe/ogl)** quando eu preciso só de um plano, câmera mínima e um shader GLSL enxuto, sem pagar o peso de uma engine inteira.
- **[Three.js](https://threejs.org/) + [React Three Fiber](https://r3f.docs.pmnd.rs/) + [Drei](https://github.com/pmndrs/drei)** (ou **[Babylon.js](https://www.babylonjs.com/)** em cenários específicos de engine completa) quando o projeto envolve modelos glTF, iluminação física, seleção de objetos, cortes ou integração profunda com estado React.
- **[vGPU](https://vgpu.labs.vercel.dev/examples)** (`vercel-labs/vgpu`), a biblioteca WebGPU da Vercel Labs, quando o foco são **shaders WGSL modulares e compute shaders** com tipagem limpa, ciclo de vida explícito de buffers/dispositivos e paridade entre navegador e testes automatizados.

Para não ficar só na teoria, o laboratório abaixo roda **ao vivo dentro deste post** usando `@vgpu/core` e WGSL compilado no navegador via WebGPU — com fallback automático e matematicamente equivalente para WebGL2 (GLSL 300 es) e Canvas 2D caso o navegador não exponha `navigator.gpu`. Mude de cena, arraste sobre o campo, teste o teto de **DPR** observando o framebuffer e o `frame p95`, alterne o tema do site (claro/escuro) e abra o botão **Ver WGSL** para inspecionar o shader real.

:::gpu-shader-lab{preset=fluid}
Laboratório GPU ao vivo com três shaders procedurais em Signal & Ink (`Campo de fluxo`, `Lente gravitacional` e `Topografia 3D`), inicializado sob demanda com `@vgpu/core` (WebGPU + WGSL), fallback transparente para WebGL2/Canvas 2D, leitura dinâmica dos tokens de tema e telemetria real de FPS e p95.
:::

O ponto mais importante dessa demonstração não é só o visual: é **como ela se comporta como código de produção**. Ela não entra nos 4 chunks estáticos da página inicial, só baixa o motor quando chega perto da tela, pausa o `requestAnimationFrame` assim que sai da área visível ou quando a aba vai para segundo plano, lê as cores dos tokens CSS via `paintColor()` para acompanhar o tema claro e escuro sem um único hex fixo no shader, e respeita `prefers-reduced-motion` renderizando um quadro estático sob demanda.

Role o passo a passo abaixo para ver a estrutura exata que sustenta esse ciclo de vida com `@vgpu/core`:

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
**Detecção honesta, sem quebrar navegadores antigos.** Antes de importar qualquer biblioteca de GPU, conferimos `navigator.gpu` e o adaptador real. Se não existir, a função devolve `null` e a cadeia cai direto para WebGL2 ou Canvas 2D — o leitor nunca vê uma tela preta com mensagem de erro.
:::

:::step{lines=8-11}
**Import dinâmico e escopo limpo.** `@vgpu/core` entra via `import()` somente quando o componente entra perto da viewport. O `Device` encapsula o `GPUDevice` nativo com rastreamento de ciclo de vida e `dispose()` previsível.
:::

:::step{lines=13-27}
**Shader WGSL, uniform buffer alinhado e bindings tipados.** `device.createShader()` compila o WGSL via `@vgpu/wgsl`, `uniformBuffer` reserva 112 bytes alinhados em blocos de 16 bytes (incluindo os quatro tokens de cor do tema atual), e os helpers `bind.uniform` e `bind.resource` eliminam boilerplate repetitivo.
:::

:::step{lines=36-45}
**Validar antes de tocar no canvas.** O `errorScope` valida shader e pipeline *antes* de chamar `canvas.getContext('webgpu')`. Esse detalhe evita prender o elemento `<canvas>` a um contexto WebGPU falho e garante que o fallback WebGL2 consiga assumir o mesmo elemento sem recriar o DOM.
:::
::::

## O acabamento que faz a interface parecer cara — sem virar colagem

Boa parte das interfaces que impressionam não depende de um mundo 3D inteiro, mas de **um elemento autoral bem resolvido**: um mapa estilizado de verdade, um controle tátil ou um componente de dados com micro-feedback impecável.

Além das coleções que já cataloguei na [caixa de ferramentas](/blog/caixa-de-ferramentas-front-end) (shadcn/ui, React Bits, Skiper UI, Componentry, KokonutUI, Bklit UI e Animate UI), quatro recursos aparecem muito quando quero subir o nível visual de um produto:

- **[mapcn](https://www.mapcn.dev/)** — mapas interativos prontos para React + Tailwind + shadcn sobre MapLibre, com marcadores, rotas e estilo coerente com o tema do site (em vez de um iframe genérico de mapa).
- **[Spline](https://spline.design/)** — ótimo para testar iluminação, vidro, profundidade e cenas 3D leves no navegador antes de decidir se vale portar para Three.js ou shader puro.
- **[Uiverse](https://uiverse.io/)**, **[Aceternity UI](https://ui.aceternity.com/)** e **[Magic UI](https://magicui.design/)** — ótimos catálogos abertos para estudar **como** um botão, toggle, spotlight ou cartão interativo foi construído.

A regra para não transformar o projeto em uma colagem de demos diferentes continua a mesma: **eu estudo o mecanismo e visto a peça com o sistema visual do projeto**. Cores viram tokens semânticos (`light-dark()`), fontes acompanham a hierarquia da página, sombras excessivas somem e qualquer efeito puramente decorativo que compete com a ação principal vai embora.[^contraste]

## Performance em 3D e GPU: disciplina de handoff

Cena bonita que cai para 18 FPS no notebook do cliente é defeito, não virtude. Quando trabalho em interfaces 3D mais pesadas — como visualizadores operacionais ou cenas com centenas de objetos em React Three Fiber e Three.js —, eu evito sair “otimizando no escuro” e trato performance como engenharia mensurável.

As referências técnicas que mais moldaram meu critério em produção são abertas e valem a leitura antes de qualquer refactor pesado:

- **[Shopify BFCM Globe](https://shopify.engineering/how-we-built-shopifys-bfcm-2023-globe)** — referência direta de `InstancedMesh`, shaders customizados, dados em tempo real e arquitetura limpa em React Three Fiber.
- **[That Open Engine](https://docs.thatopen.com/)** — engenharia pesada para modelos técnicos com fragmentos, Web Workers e seleção individual sem derreter a main thread.
- **[Basement Studio sobre instancing](https://tympanus.net/codrops/2025/07/10/three-js-instances-rendering-multiple-objects-simultaneously/)** — redução agressiva de *draw calls* reutilizando geometria e material.
- **[Bruno Simon](https://bruno-simon.com/)**, **[Google Model Viewer](https://modelviewer.dev/)**, **[Lusion](https://lusion.co/)** e **[Active Theory](https://activetheory.net/)** — referências para qualidade adaptativa, resolução dinâmica, gerenciamento de memória e carregamento progressivo.

Na hora de diagnosticar e priorizar, o fluxo que passo para mim mesmo e para os agentes segue três ondas claras:

| Prioridade | Técnica | O que resolve na prática |
| --- | --- | --- |
| **P0** | Profiling antes de mexer (`Chrome DevTools`, `renderer.info`, [`r3f-perf`](https://github.com/utsuboco/r3f-perf), [`Spector.js`](https://spector.babylonjs.com/)) | Separa gargalo de CPU, GPU, React, rede ou raycasting com evidência |
| **P0** | `InstancedMesh`, batching e materiais compartilhados | Derruba *draw calls* em objetos repetidos mantendo IDs de negócio estáveis |
| **P0** | Zero `setState` por quadro + `frameloop="demand"` com `invalidate()` | Evita re-renderizar a árvore React a 60 Hz e para a GPU quando a cena está parada |
| **P1** | LOD, culling espacial, [`glTF Transform`](https://gltf-transform.dev/) (Meshopt/Draco) e KTX2/Basis | Reduz peso de rede, VRAM e triângulos distantes medindo o custo de decodificação |
| **P1** | DPR adaptativo (`1×` celular, `1,5×` desktop) e [`three-mesh-bvh`](https://github.com/gkjohnson/three-mesh-bvh) | Corta custo de pixel em telas Retina e acelera seleção/raycasting em malhas complexas |
| **P2** | Web Workers e POCs isoladas em WebGPU (`vGPU` / `WebGPURenderer`) | Tira processamento pesado da main thread e valida ganhos de GPU sem reescrever o app |

E nenhuma otimização vale sem metas explícitas e honestas:

| Métrica | Meta de referência | Como validar |
| --- | --- | --- |
| Taxa de quadros em navegação | 60 FPS no hardware-alvo (30 FPS em perfil reduzido) | Mediana, **p95 e p99** de frame time (meta ≤ 16,67 ms) |
| Draw calls em cena típica | Teto inicial de ~150 (ajustado à escala real da cena) | `renderer.info.render.calls` no mesmo cenário reproduzível |
| Cena ociosa ou fora da tela | 0 quadros renderizados sem animação ativa | `IntersectionObserver`, `visibilitychange` e `frameloop="demand"` |
| Memória em ciclos de navegação | Sem crescimento persistente ao montar/desmontar | Heap snapshot após 5 ciclos de entrada e saída da rota |

:::quote{cite="Regra do meu handoff técnico de 3D"}
Não reconstrua a aplicação por padrão, não migre de tecnologia sem evidência e nunca invente uma métrica que não foi medida no projeto real.
:::

## Como eu direciono agentes de IA (e modelos mais avançados)

Modelos mais avançados de LLM — como as linhas de fronteira de famílias como **Claude**, **GPT / Codex** e **Gemini** — elevam bastante o teto técnico: já conseguem escrever shaders WGSL/GLSL com boa iluminação, estruturar cenas em React Three Fiber e coordenar timelines GSAP com limpeza correta no React. Não vale se prender a um número de versão específico, porque os modelos mudam rápido; o que continua fazendo diferença de verdade é **a organização do repositório, o repertório visual entregue e a clareza do prompt**.

Modelo forte amplifica a direção que recebe — para o bem e para o mal. Um pedido vago continua gerando código chamativo no primeiro minuto e frágil na primeira revisão. Quando eu quero um resultado organizado e com acabamento de produto, eu monto o pedido em **cinco camadas**:

1. **Referência visual e de engenharia.** Links reais (Mobbin, Awwwards, Component Gallery, Shopify BFCM) dizendo *o que observar* em cada um.
2. **Verdade do repositório.** `PRODUCT.md`, `DESIGN.md`, tokens CSS reais, convenções de idioma e restrições de arquitetura (por exemplo: não inflar os chunks estáticos da home).
3. **Skills como régua de revisão.** Uso skills como [Impeccable](https://impeccable.style/docs/impeccable/), [Taste Skill](https://www.tasteskill.dev/), [emilkowalski/skills](https://github.com/emilkowalski/skills) e [UI Skills](https://www.ui-skills.com/) para dar vocabulário de design, auditoria de contraste e detector de interface genérica ao agente.
4. **Orçamento de movimento, GPU e estados.** Curvas, duração máxima, compositor-only, `prefers-reduced-motion`, fallback sem WebGPU, estados de vazio/erro e limpeza de recursos (`dispose` / `ctx.revert()`).
5. **Fluxo incremental com verificação real.** O agente primeiro inspeciona e mede o baseline, implementa em fatias pequenas, roda testes/lint/build e **abre o navegador para ver o resultado renderizado** em desktop e celular, no tema claro e no escuro.

Abaixo você pode escolher o cenário que precisa — **UI & animações**, **Animação de impacto**, **3D & GPU (Three / vGPU)** ou o **Guia completo p/ agente** —, ligar ou desligar as camadas para comparar com um prompt vago e clicar em **Copiar prompt** para colar direto em qualquer agente de código:

:::agent-brief-builder
Kit interativo de prompts prontos para agentes de código: escolha entre animações de UI, coreografia de impacto, cenas 3D/GPU ou o playbook completo deste artigo, ajuste as cinco camadas de direção e copie em um clique.
:::

## O checklist antes de subir para produção

Antes de considerar uma tela animada ou interativa pronta, eu passo pela mesma conferência curta — tanto no código que escrevo na mão quanto no que construo com agentes:

1. **Carregamento e chunks.** Animações pesadas, Three.js ou `vGPU` carregam só quando a rota ou a seção entra em vista? A home continua enxuta?
2. **Quadro e pausa.** O `frame time p95` fica abaixo de 16,7 ms? O laço para de verdade quando rolo para longe ou troco de aba?
3. **Dois temas e contraste.** Sem hex solto no componente ou no shader. Texto ≥ 4,5:1 e controles ≥ 3:1 no claro e no escuro.
4. **Teclado e `prefers-reduced-motion`.** Dá para operar tudo sem mouse, o foco é visível, nada depende só de hover e o modo de movimento reduzido mantém a experiência completa.
5. **Celular e fallback.** Testado em 375 px de largura sem rolagem horizontal acidental e verificado sem WebGPU disponível.

É essa combinação — **bom repertório visual, disciplina de GPU/movimento e um handoff claro para agentes fortes** — que faz uma interface parecer construída por um time cuidadoso, e não montada às pressas a partir de um template.

::dossier-ask{q="Como o Marcus estrutura arquitetura front-end, sistemas de movimento e projetos de interface com agentes de IA?" lens="engineer" label="Explorar no Dossiê"}

[^caixa]: Se você procura o catálogo direto das dezoito ferramentas gratuitas com licenças e comandos de instalação, ele continua separado em [Minha caixa de ferramentas de front-end](/blog/caixa-de-ferramentas-front-end) e no [/kit/front-end](/kit/front-end).
[^firecrawl]: Em projetos de cliente, antes de abrir qualquer galeria de inspiração eu rodo pesquisa sobre a marca real do cliente (site oficial, manual de identidade e extração via Firecrawl) para gerar os tokens a partir da identidade de quem contratou.
[^reverter]: No React, toda timeline GSAP deve viver dentro de `gsap.context()` (ou `useGSAP`) com `ctx.revert()` na desmontagem. Sem limpeza, cada navegação deixa tweens e ScrollTriggers órfãos disputando o DOM.
[^contraste]: Neste site, `tests/theme.test.ts` calcula automaticamente a taxa de contraste WCAG AA de cada par de tokens `light-dark()` direto do CSS a cada execução da suíte de testes.
