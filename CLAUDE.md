# marcus-portfolio

Portfólio e Diário (blog) de Marcus Boni. React 19, Vite 8 (Rolldown),
TypeScript 6, Tailwind v4, GSAP + Lenis, Firebase, hospedado na Netlify com
edge functions.

## Comandos

```bash
pnpm dev      # servidor de desenvolvimento (porta 5173)
pnpm build    # tsc -b && vite build
pnpm lint     # eslint
pnpm test     # vitest run
```

## Antes de mexer em interface

- **Identidade:** `DESIGN.md` descreve o sistema Signal & Ink (tokens, tipos,
  componentes, regras de acessibilidade). Os tokens vivem no `@theme` de
  `src/styles/index.css`.
- **Referências de componentes e motion:** `docs/UI_REFERENCES.md` cataloga
  React Bits, Skiper UI, Componentry, KokonutUI, Bklit UI e Animate UI, com
  instalação, licença, o que serve para este projeto e o que já foi portado. A
  regra é estudar o padrão e portar para as primitivas daqui; instalar é
  exceção.
- **Texto:** toda cópia vai em `src/i18n/translations.tsx`, nos dois idiomas
  (a interface `Translation` quebra o build se faltar um).
- **Primitivas de motion que já existem** — use antes de criar outra:
  `useGsapScope`, `useScrollReveal` (`lines`, `chars`, `ink`), `useMagnetic`,
  `useScramble`, `useScrollHeader`, `HoverItalic`, `Marquee`, `SectionHeading`,
  `PostPlate`, `ThemeToggle`. O ease padrão do GSAP é `EASE_SIGNAL`
  (`src/animations/gsap.ts`).
- Toda animação precisa de caminho para `prefers-reduced-motion` e nenhum loop
  roda fora da tela.

## Armadilhas

1. **Chunks da home.** A home carrega exatamente 4 chunks estáticos
   (`rolldown-runtime`, `react`, `router`, `motion`). Depois de mexer em
   dependências ou em `manualChunks`, confira:

   ```bash
   pnpm build && grep -o 'modulepreload[^>]*href="/assets/[^"]*"' dist/index.html
   ```

   Os comentários de `vite.config.ts` explicam por que cada regra existe; não
   crie regra para o pipeline remark/rehype nem inclua `@shikijs/langs`.
   Um componente em `lazy()` que importa `@/animations/gsap` também quebra a
   conta: o Rolldown tira módulos compartilhados da entrada e a home passa a
   pré-carregar 7 chunks. Deixe o componente estático e ponha em `import()` só
   o módulo pesado, como `CodeField` faz com `animations/codeField`.
2. **Hooks de animação e montagem.** `useScrollReveal` e `useGsapScope` ligam a
   animação no efeito de montagem do componente que os chama. Se o elemento só
   aparece depois (dados assíncronos), o efeito já rodou, não achou o nó e um
   `[data-reveal]` fica `visibility: hidden` para sempre. Coloque o hook num
   componente que só monta quando o elemento existe (veja `PostTitle` em
   `src/blog/pages/BlogPost.tsx`).
3. **Troca de idioma remonta a página.** `<main key={locale}>` recria todas as
   seções para o SplitType e os ScrollTriggers refazerem o trabalho. Qualquer
   coisa fora do `<main>` que observe seções (o `SectionRail`, por exemplo)
   precisa reagir a `locale`.
   Quem devolve o leitor ao lugar em que estava é `src/lib/hold-place.ts`.
4. **O fundo do hero imprime o próprio código.** O texto atrás do nome é
   `src/animations/codeField.ts` lido com `?raw`: o comentário de abertura do
   arquivo aparece na tela, então escreva-o para ser lido. Os glifos são
   rasterizados uma vez numa máscara e cada quadro só sombreia um buffer
   pequeno; não desenhe texto por quadro. A textura das margens (`CodeTooth`)
   fica sob o `<main>`, que por isso é `isolate` na home e no Diário: sem isso
   ela passa por cima do conteúdo. Na home ela imprime o componente da seção
   em vista (`import.meta.glob` com `?raw` sobre `src/components/sections`):
   seção nova entra no mapa `COMPONENT` de `CodeTooth.tsx`, e quem precisar
   da seção ativa usa `useActiveSection`, como o `SectionRail`.
5. **Testes que fixam contrato de interface.** `tests/stack-content.test.ts`
   (todas as tecnologias visíveis, uma vez, sem painel fechado),
   `tests/work-accessibility.test.ts` (galeria sem motion) e
   `tests/blog-article-semantics.test.ts` (um `h1`, `lang`, datas em `<time>`,
   trilha e links relacionados). Mudou a marcação? Rode `pnpm test`.

6. **Blocos do corpo do post.** `PostBody` renderiza fora do `LanguageProvider`
   (preview do admin, testes): dentro dele use `useBodyLabels()`, nunca
   `useLanguage`. Diretiva nova passa por quatro lugares: `remark-blog.ts`, o
   mapa de componentes do `PostBody`, o de `netlify/lib/blog-html.ts` e o mock
   de `directives` em `tests/blog-client-seo.test.ts`.

7. **O conteúdo publicado vem do CMS.** Perfil, projetos, experiência e
   tecnologias são lidos do Firestore (`content/site`) e substituem os padrões
   de `src/data/profile.ts` assim que carregam. Mudar o padrão não muda o site
   publicado: a lista precisa ser salva em `/admin`. Para tecnologias,
   `/admin → Perfil` mostra as que faltam e as adiciona com um clique. Os
   padrões têm cópias que os testes conferem: o texto estático de
   `index.html`, `public/llms-full.txt`, `netlify/lib/agent-docs.ts` e
   `public/api/v1/*.json` (este último se regenera com
   `pnpm exec vitest run tests/api-payloads.test.ts -u`). Entrega com
   `home: false` fica fora da seção Experiência da home, mas continua no
   dossiê, no `/fit`, na API e nessas cópias; o dossiê só enxerga como
   evidência o que está em `projects` e `experience.projects`, não as notas.

8. **Tema claro e escuro.** Cada token é um par `light-dark()` em "Colour
   scheme" de `src/styles/index.css`; `ink` é sempre a página e `bone` o texto,
   nos dois temas. Não escreva hex em componente. O que pinta fora do CSS
   (canvas) não pode ler o token cru, que em script ainda é o par
   inteiro: use `paintColor(el, '--color-…')` e redesenhe com `useTheme()`
   (`src/lib/theme.ts`). Valor que não é cor (`--dim`) não cabe em
   `light-dark()` e se ramifica por `:has(meta)` mais `@media`. Os valores
   claros têm cópias em `public/page.css`, `public/404.html` e
   `netlify/lib/kit.ts` (este regenera as páginas com
   `pnpm exec vitest run tests/kit.test.ts -u`); `tests/theme.test.ts` confere
   as cópias e o contraste AA de cada par. As páginas estáticas não têm script
   (teste em `tests/trust-pages.test.ts`), então seguem só o sistema.

9. **A seção de ferramentas monta um produto (fig. 02).** Cinco números de 0 a 1
   (`plan`, `ai`, `test`, `review`, `sign`) dizem o estado inteiro da cena, e
   cada peça calcula a posição a partir deles no shader de
   `src/animations/assembly.ts`: não há simulação. A abertura é ligar os cinco
   em ordem; desligar uma etapa é o mesmo caminho de volta. Os tempos ficam em
   `OPENING`, no componente `Assembly.tsx`. O motor é carregado por `import()` e
   não pode importar `@/animations/gsap` (armadilha 1). Os produtos são os
   projetos do CMS com `demo`, e as ferramentas acesas saem de `toolsIn`
   (`src/lib/stack-tools.ts`), que lê o `stack` e a descrição do projeto. A
   seção tem teto de palavras em `tests/stack-content.test.ts`: o pedido foi
   mostrar em vez de escrever. Sem WebGL2 fica a capa parada. O CMS responde
   com objetos novos: compare o filme do projeto (`sameFilm`), nunca o objeto,
   ou a cena pronta se desmonta quando o conteúdo chega.

10. **O contato é uma carta.** As opções vivem em
   `src/lib/letter.ts` e as frases delas em `t.contact`: opção nova pede texto
   nos dois idiomas. A mensagem enviada é só a composição dessas frases com a
   nota, então o esquema de `messages` e o `firestore.rules` não mudam.
   **O servidor de desenvolvimento grava no Firestore de produção:** enviar o
   formulário em localhost põe uma mensagem real no `/admin`. Para testar o
   envio, troque `src/lib/messages.ts` por um simulador num plugin do Vite e
   confira que ele foi servido antes de clicar. O texto que muda sozinho usa
   `Written`, nunca SplitType, que briga com a atualização do React.

## Diário em desenvolvimento

Sem posts publicados o índice mostra o estado vazio. Para desenhar e revisar com
conteúdo, abra `/blog?demo=1` no servidor de desenvolvimento: os registros de
exemplo de `src/blog/dev-fixtures.ts` substituem o Firestore até `/blog?demo=0`.
O ramo é eliminado no build de produção.

## Documentação

| Arquivo | Assunto |
| --- | --- |
| `DESIGN.md` | Sistema visual, componentes e regras de interação |
| `docs/UI_REFERENCES.md` | Bibliotecas de referência e padrões portados |
| `docs/BLOG.md` | Arquitetura, publicação e sintaxe do Diário |
| `docs/SEO.md` | Contrato de SEO e HTML renderizado na edge |
| `docs/ANALYTICS.md` | Definições das métricas do painel |
| `docs/ADMIN_SETUP.md` | Configuração do `/admin` |
| `docs/AGENTS.md` | Endpoints e documentos para agentes |
