import type { Locale } from '@/i18n/translations'

export interface ExportTocEntry {
  readonly depth: number
  readonly text: string
}

export interface ExportPostInput {
  slug: string
  title: string
  subtitle?: string
  excerpt?: string
  url: string
  publishedAt?: string
  tags: readonly string[]
  body: string
  toc: readonly ExportTocEntry[]
  lang: Locale
}

/**
 * Strips custom remark-directive fences (`:::callout`, `::::steps`,
 * `:::gpu-shader-lab`, `::dossier-ask`, etc.) into clean, portable Markdown so
 * any coding agent or reader pasting the file gets pure Markdown without
 * blog-specific syntax noise.
 */
export function stripBlogDirectives(markdown: string, lang: Locale = 'pt'): string {
  const isPt = lang !== 'en'
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let inFence = false

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      out.push(line)
      continue
    }
    if (inFence) {
      out.push(line)
      continue
    }

    // Leaf directives like `::dossier-ask{...}` or `::repo{owner=a name=b}`
    const repoMatch = line.match(/^::repo\{([^}]*)\}\s*$/)
    if (repoMatch) {
      const attrs = repoMatch[1]
      const owner = attrs.match(/owner=([^\s}]+)/)?.[1]
      const name = attrs.match(/name=([^\s}]+)/)?.[1]
      const desc = attrs.match(/desc="([^"]+)"/)?.[1]
      if (owner && name) {
        out.push(
          `- [${owner}/${name}](https://github.com/${owner}/${name})${desc ? ` — ${desc}` : ''}`,
        )
      }
      continue
    }
    if (/^::[a-z0-9-]+(\{[^}]*\})?\s*$/i.test(line)) {
      continue
    }

    // Closing container directive fences (`:::` or `::::`)
    if (/^:{3,}\s*$/.test(line)) {
      continue
    }

    // Opening container directive fences (`:::takeaways`, `:::callout{...}`, etc.)
    const openMatch = line.match(/^:{3,}([a-z0-9-]+)(?:\{([^}]*)\})?\s*$/i)
    if (openMatch) {
      const name = openMatch[1].toLowerCase()
      const attrs = openMatch[2] ?? ''
      const title = attrs.match(/title="([^"]+)"/)?.[1]
      if (name === 'takeaways') {
        out.push(`### ${title || (isPt ? 'Em resumo' : 'In short')}`)
      } else if (name === 'callout' && title) {
        out.push(`**${title}**`)
      }
      continue
    }

    out.push(line)
  }

  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Extracts bullet items from the first `:::takeaways` block, if any. */
export function extractTakeaways(markdown: string): string[] {
  const match = markdown
    .replace(/\r\n/g, '\n')
    .match(/^:::takeaways(?:\{[^}]*\})?\n([\s\S]*?)^:::\s*$/m)
  if (!match) return []
  return match[1]
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim())
}

/** Builds a clean, portable `.md` document representing the full entry. */
export function buildPortableMarkdown(input: ExportPostInput): string {
  const isPt = input.lang !== 'en'
  const date = input.publishedAt ? input.publishedAt.slice(0, 10) : ''
  const metaParts = [
    `${isPt ? 'Autor' : 'Author'}: Marcus Boni`,
    date ? `${isPt ? 'Data' : 'Date'}: ${date}` : '',
    `${isPt ? 'Fonte' : 'Source'}: ${input.url}`,
    input.tags.length > 0 ? `Tags: ${input.tags.join(', ')}` : '',
  ].filter(Boolean)

  const sections = [
    `# ${input.title}`,
    input.subtitle ? `> ${input.subtitle}` : '',
    metaParts.join(' · '),
    '---',
    stripBlogDirectives(input.body, input.lang),
  ].filter(Boolean)

  return `${sections.join('\n\n')}\n`
}

/**
 * Builds a concise, agent-ready summary + prompt wrapper from any post so
 * readers can paste the distilled guidance straight into any coding agent.
 */
export function buildAgentSummaryPrompt(input: ExportPostInput): string {
  const isPt = input.lang !== 'en'
  const takeaways = extractTakeaways(input.body)
  const sections = input.toc
    .filter((entry) => entry.depth === 2)
    .map((entry, idx) => `${idx + 1}. ${entry.text}`)

  const lines: string[] = isPt
    ? [
        `# Contexto e boas práticas — ${input.title}`,
        '',
        `Use este resumo do artigo de Marcus Boni como guia técnico ao trabalhar no meu repositório:`,
        `- Artigo completo (também disponível em Markdown via \`Accept: text/markdown\`): ${input.url}`,
      ]
    : [
        `# Context & best practices — ${input.title}`,
        '',
        `Use this summary of Marcus Boni's article as technical guidance while working in my repository:`,
        `- Full article (also served as Markdown via \`Accept: text/markdown\`): ${input.url}`,
      ]

  const lead = input.excerpt || input.subtitle
  if (lead) {
    lines.push('', `## ${isPt ? 'Resumo' : 'Summary'}`, lead)
  }

  if (takeaways.length > 0) {
    lines.push(
      '',
      `## ${isPt ? 'Pontos-chave' : 'Key takeaways'}`,
      ...takeaways.map((item) => `- ${item}`),
    )
  }

  if (sections.length > 0) {
    lines.push('', `## ${isPt ? 'Tópicos cobertos' : 'Topics covered'}`, ...sections)
  }

  lines.push(
    '',
    `## ${isPt ? 'Como aplicar no meu projeto' : 'How to apply to my project'}`,
    ...(isPt
      ? [
          '1. Inspecione primeiro a estrutura, tokens visuais, dependências e convenções do meu repositório.',
          '2. Aplique apenas o que faz sentido para o meu contexto, mantendo código organizado, acessível e performático.',
          '3. Valide o resultado com build, testes e conferência visual antes de concluir.',
        ]
      : [
          '1. Inspect my repository structure, design tokens, dependencies and conventions first.',
          '2. Apply only what fits my project cleanly, keeping the implementation organized, accessible and fast.',
          '3. Verify the result with build, tests and visual checks before wrapping up.',
        ]),
  )

  return `${lines.join('\n')}\n`
}

/** Triggers a client-side download of the article as a `.md` file. */
export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
