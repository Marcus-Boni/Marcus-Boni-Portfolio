// React ships CommonJS. Deno (Netlify's edge bundler) exposes only the default
// export of a CommonJS module, so named imports fail at packaging time even
// though Vite and Vitest accept them. Keep these as default imports.
import React, { type ReactNode } from 'react'
// The browser entry avoids Node streams in Netlify's Deno runtime.
import ReactDOMServer from 'react-dom/server.browser'
import Markdown, { defaultUrlTransform, type Components } from 'react-markdown'
import rehypeSlug from 'rehype-slug'
import remarkDirective from 'remark-directive'
import remarkGfm from 'remark-gfm'

import { remarkBlogDirectives } from '../../src/blog/lib/remark-blog.ts'
import { articleHeadings } from '../../src/blog/lib/article-headings.ts'
import { parseTokenAlternatives } from '../../src/blog/lib/token-alternatives.ts'
import {
  blogIndexPath,
  collapseLegacyPairs,
  isBilingual,
  localizedMeta,
  type BlogLocale,
} from './blog-locale.ts'
import { postCanonicalUrl, safeImage, SITE_URL, validDate } from './blog-seo.ts'
import { escapeHtml, type EdgePost, type EdgeMedia } from './firestore.ts'

const h = React.createElement
const { renderToStaticMarkup } = ReactDOMServer

type BodyMedia = Record<string, EdgeMedia>
type DirectiveProps = { children?: ReactNode; [key: string]: unknown }

function trustedVideo(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.startsWith('//')) return undefined
  if (value.startsWith('/')) return new URL(value, SITE_URL).origin === SITE_URL ? value : undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && (url.hostname === 'firebasestorage.googleapis.com' ||
      url.hostname.endsWith('.firebasestorage.app')) ? url.href : undefined
  } catch { return undefined }
}

/** Render the same Markdown vocabulary as PostBody; raw HTML and unsafe URLs stay inert. */
export function renderMarkdown(body: string, media: BodyMedia = {}, lang: BlogLocale = 'pt'): string {
  const en = lang === 'en'
  const standard: Components = {
    p: ({ node, children }) => {
      const kids = node?.children ?? []
      const elements = kids.filter((child) => child.type === 'element')
      const imagesOnly = elements.length > 0 && !kids.some((child) => child.type === 'text' && child.value.trim()) &&
        elements.every((child) => child.tagName === 'img')
      return imagesOnly ? h('div', null, children) : h('p', null, children)
    },
    img: ({ src, alt, title }) => {
      const url = typeof src === 'string' ? src : ''
      const ref = url.startsWith('media:') ? media[url.slice(6)] : undefined
      const safe = safeImage(ref?.src ?? (url.startsWith('media:') ? undefined : url))
      const caption = title || ref?.caption
      return safe ? h('figure', null, h('img', { src: safe, alt: alt || ref?.alt || '',
        width: ref?.width && ref.width > 0 ? ref.width : undefined,
        height: ref?.height && ref.height > 0 ? ref.height : undefined,
        loading: 'lazy', decoding: 'async' }), caption ? h('figcaption', null, caption) : null) :
        h('span', null, `${en ? 'Image not found' : 'Imagem não encontrada'}: ${alt ?? ''}`)
    },
    a: ({ href, children }) => h('a', { href: href?.startsWith('media:') ? undefined : href }, children),
  }
  // The interactive blocks read as plain structure here: a walkthrough is its
  // code followed by a list of steps. Footnotes stay a list at the end.
  const plain = (tag: string) => ({ children }: DirectiveProps) => h(tag, null, children)
  const directives = {
    'x-takeaways': ({ children, title }: DirectiveProps) => h('aside', null,
      h('p', null, h('strong', null, typeof title === 'string' ? title : (en ? 'In short' : 'Em resumo'))), children),
    'x-steps': plain('div'), 'x-steps-stage': plain('div'), 'x-steps-pane': plain('div'),
    'x-steps-notes': plain('ol'), 'x-step': plain('li'),
    'x-callout': ({ children, title, type }: DirectiveProps) => h('aside', null,
      h('p', null, h('strong', null, typeof title === 'string' ? title :
        type === 'tip' ? (en ? 'Tip' : 'Dica')
          : type === 'warn' ? (en ? 'Heads up' : 'Atenção')
            : type === 'danger' ? (en ? 'Careful' : 'Cuidado')
              : (en ? 'Note' : 'Nota'))), children),
    'x-quote': ({ children, cite }: DirectiveProps) => h('figure', null,
      h('blockquote', null, children), typeof cite === 'string' ? h('figcaption', null, cite) : null),
    'x-report-comparison': ({ children }: DirectiveProps) => h('figure', null, h('figcaption', null, children)),
    'x-gpu-shader-lab': ({ children }: DirectiveProps) => h('figure', null, h('figcaption', null, children)),
    'x-motion-choreography': ({ children }: DirectiveProps) => h('figure', null, h('figcaption', null, children)),
    'x-agent-brief-builder': ({ children }: DirectiveProps) => h('figure', null, h('figcaption', null, children)),
    'x-gallery': ({ children }: DirectiveProps) => h('div', null, children),
    'x-youtube': ({ id, title }: DirectiveProps) => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id)
      ? h('figure', null, h('a', { href: `https://www.youtube.com/watch?v=${id}` },
        h('img', { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: typeof title === 'string' ? title : 'YouTube', loading: 'lazy' }),
        typeof title === 'string' ? title : 'YouTube')) : h('p', null, en ? 'YouTube video with invalid id.' : 'Vídeo do YouTube com id inválido.'),
    'x-video': ({ src, poster, caption }: DirectiveProps) => trustedVideo(src)
      ? h('figure', null, h('video', { src: trustedVideo(src), poster: trustedVideo(poster), controls: true, preload: 'none' }),
        typeof caption === 'string' ? h('figcaption', null, caption) : null)
      : h('p', null, en ? 'Video with invalid or disallowed URL.' : 'Vídeo com endereço inválido ou não permitido.'),
    'x-repo': ({ owner, name, desc }: DirectiveProps) => typeof owner === 'string' && typeof name === 'string' &&
      /^[A-Za-z0-9._-]{1,100}$/.test(owner) && /^[A-Za-z0-9._-]{1,100}$/.test(name)
      ? h('p', null, h('a', { href: `https://github.com/${owner}/${name}` }, `${owner}/${name}`),
        typeof desc === 'string' ? ` — ${desc}` : null)
      : h('p', null, en ? 'Invalid repository.' : 'Repositório inválido.'),
    'x-dossier-ask': ({ q, lens, label, children }: DirectiveProps) => {
      const prompt = typeof q === 'string' ? q.trim() : ''
      if (!prompt) return null
      const safeLens = lens === 'recruiter' || lens === 'client' ? lens : 'engineer'
      const params = new URLSearchParams({ lens: safeLens, q: prompt })
      const href = `${en ? '/en/ask' : '/ask'}?${params.toString()}`
      return h(
        'aside',
        null,
        h('p', null, h('strong', null, prompt)),
        children,
        h('p', null, h('a', { href }, typeof label === 'string' && label ? label : (en ? 'Ask Dossier' : 'Perguntar no Dossiê'))),
      )
    },
    'x-ai-tokens': ({ prompt, spec }: DirectiveProps) => {
      const slots = parseTokenAlternatives(typeof spec === 'string' ? spec : '')
      if (slots.length === 0) return null
      const sentence = [
        typeof prompt === 'string' ? prompt.trim() : '',
        ...slots.map((slot) => slot.chosen.text),
      ]
        .filter(Boolean)
        .join(' ')
      return h('figure', null, h('p', null, sentence))
    },
  }
  return renderToStaticMarkup(h(Markdown, {
    remarkPlugins: [remarkGfm, remarkDirective, remarkBlogDirectives], rehypePlugins: [rehypeSlug, articleHeadings],
    remarkRehypeOptions: { footnoteLabel: en ? 'Notes' : 'Notas' },
    urlTransform: (url: string) => url.startsWith('media:') ? url : defaultUrlTransform(url),
    components: { ...standard, ...directives } as Components,
    children: body,
  }))
}

// This style lives inside root and disappears when React mounts. It also keeps
// the document readable when JavaScript or the application stylesheet cannot load.
const fallbackStyle = `<style>.blog-document{max-width:72ch;margin:auto;padding:2rem 1.25rem;font-family:Archivo,system-ui,sans-serif;line-height:1.7}.blog-document nav{font-size:.9rem;margin-bottom:3rem}.blog-document h1{font-family:"Instrument Serif",Georgia,serif;font-size:clamp(2.5rem,7vw,4rem);line-height:1.08;margin-bottom:1.5rem;overflow-wrap:anywhere}.blog-document h2{font-size:1.6rem;line-height:1.3;margin:2rem 0 1rem}.blog-document h3{font-size:1.3rem;margin:1.5rem 0 .75rem}.blog-document p{margin:1rem 0}.blog-document ul,.blog-document ol{padding-left:1.5rem}.blog-document li{margin:1.5rem 0}.blog-document a{text-decoration:underline;text-underline-offset:.2em}.blog-document img,.blog-document video{max-width:100%;height:auto}.blog-document pre{overflow:auto;padding:1rem;background:color-mix(in srgb,currentColor 8%,transparent)}.blog-document table{display:block;overflow:auto}.blog-document th,.blog-document td{padding:.5rem}.blog-document aside,.blog-document blockquote{border-left:2px solid #b85c38;padding-left:1rem;margin:1.5rem 0}.blog-document article header{margin-bottom:3rem}</style>`

function navigation(lang: BlogLocale): string {
  const index = blogIndexPath(lang)
  return lang === 'en'
    ? `<nav aria-label="Navigation"><a href="${SITE_URL}">Marcus Boni</a> · <a href="${index}">Notes</a> · <a href="/about">About</a></nav>`
    : `<nav aria-label="Navegação"><a href="${SITE_URL}">Marcus Boni</a> · <a href="${index}">Blog</a> · <a href="/about">Sobre o autor</a></nav>`
}

/** Visible dates match the schema: publication always, revision only when it is a later day. */
function dateLine(post: EdgePost, lang: BlogLocale): string {
  const published = validDate(post.publishedAt)
  if (!published) return ''
  const modified = validDate(post.updatedAt)
  const revised = modified && modified.slice(0, 10) > published.slice(0, 10)
    ? ` · ${lang === 'pt' ? 'Atualizado em' : 'Updated'} <time datetime="${modified}">${modified.slice(0, 10)}</time>` : ''
  return ` · <time datetime="${published}">${published.slice(0, 10)}</time>${revised}`
}

export function renderArticle(
  post: EdgePost,
  body: string,
  media: BodyMedia,
  lang: BlogLocale = post.lang,
  alternate?: { lang: BlogLocale; href: string },
): string {
  const view = localizedMeta(post, lang)
  const activeLang = view.lang
  const image = safeImage(post.coverUrl)
  const indexHref = isBilingual(post) ? blogIndexPath(activeLang) : '/blog'
  const altLink = alternate
    ? ` · <a href="${escapeHtml(alternate.href)}" hreflang="${alternate.lang === 'pt' ? 'pt-BR' : 'en'}">${alternate.lang === 'en' ? 'Read in English' : 'Ler em português'}</a>`
    : ''
  const readingLabel = view.readingMinutes > 0
    ? ` · ${activeLang === 'en' ? `${view.readingMinutes} min read` : `${view.readingMinutes} min de leitura`}`
    : ''
  const coverDims = `${post.coverWidth ? ` width="${post.coverWidth}"` : ''}${post.coverHeight ? ` height="${post.coverHeight}"` : ''}`
  const tagLinks = view.tags.length > 0
    ? `<p>${view.tags.map((tag) => `<a href="${indexHref}?tag=${encodeURIComponent(tag)}">${escapeHtml(tag)}</a>`).join(' · ')}</p>`
    : ''
  return `${fallbackStyle}<div class="blog-document">${navigation(activeLang)}<main id="main-content">
    <nav aria-label="Breadcrumb"><a href="/">Marcus Boni</a> / <a href="${indexHref}">Blog</a> / <span aria-current="page">${escapeHtml(view.title)}</span></nav>
    <article class="post-prose"><header>
    <h1>${escapeHtml(view.title)}</h1>
    ${view.subtitle ? `<p>${escapeHtml(view.subtitle)}</p>` : ''}
    <p><a rel="author" href="/about">Marcus Boni</a>${dateLine(post, activeLang)}${readingLabel}${altLink}</p>
    ${tagLinks}
    ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(view.coverAlt || view.title)}"${coverDims} fetchpriority="high" />` : ''}
    </header>${renderMarkdown(body, media, activeLang)}</article><a href="${indexHref}">${activeLang === 'en' ? 'All articles' : 'Todos os artigos'}</a></main></div>`
}

export function renderAskPage(lang: BlogLocale = 'pt'): string {
  const en = lang === 'en'
  const otherHref = en ? '/ask' : '/en/ask'
  return `${fallbackStyle}<div class="blog-document ask-document">${navigation(lang)}<main id="main-content">
    <nav aria-label="Breadcrumb"><a href="/">Marcus Boni</a> / <span aria-current="page">${en ? 'Interactive dossier' : 'Dossiê interativo'}</span></nav>
    <h1>${en ? 'Interactive dossier' : 'Dossiê interativo'}</h1>
    <p>${en
      ? 'Ask grounded questions about Marcus Boni’s stack, public repositories, production client deliveries at Optsolv, or paste a job description (/fit) to compare requirements against real evidence.'
      : 'Consulte com evidências reais a stack, repositórios públicos e entregas em produção de Marcus Boni na Optsolv, ou cole uma vaga (/fit) para avaliar aderência.'}</p>
    <ul>
      <li><a href="/about">${en ? 'About Marcus Boni' : 'Sobre Marcus Boni'}</a></li>
      <li><a href="${blogIndexPath(lang)}">${en ? 'Software engineering journal' : 'Blog de engenharia de software'}</a></li>
      <li><a href="/developers">${en ? 'JSON API & Markdown endpoints' : 'API JSON e endpoints em Markdown'}</a></li>
      <li><a href="/contact">${en ? 'Contact' : 'Contato'}</a></li>
      <li><a href="${otherHref}" hreflang="${en ? 'pt-BR' : 'en'}">${en ? 'Versão em português' : 'English version'}</a></li>
    </ul>
  </main></div>`
}

export function renderBlogIndex(posts: EdgePost[], lang: BlogLocale = 'pt'): string {
  const entries = collapseLegacyPairs(posts, lang)
  const en = lang === 'en'
  const otherIndex = en
    ? `<a href="/blog" hreflang="pt-BR">Ler em português</a>`
    : `<a href="/en/blog" hreflang="en">Read in English</a>`
  return `${fallbackStyle}<div class="blog-document">${navigation(lang)}<main id="main-content"><h1>${en ? 'Software engineering journal' : 'Blog de engenharia de software'}</h1>
    <p>${en ? 'Studies, project post-mortems and technical notes by Marcus Boni.' : 'Estudos, bastidores de projetos e notas técnicas de Marcus Boni.'}</p>
    <p><a href="/rss.xml">${en ? 'Subscribe via RSS' : 'Assinar RSS'}</a> · ${otherIndex}</p>
    ${entries.length ? `<ul>${entries.map(({ post }) => {
      const view = localizedMeta(post, lang)
      const url = postCanonicalUrl(post, lang)
      return `<li lang="${view.lang === 'pt' ? 'pt-BR' : 'en'}"><article>
      <h2><a href="${escapeHtml(url)}">${escapeHtml(view.title)}</a></h2>
      ${validDate(post.publishedAt) ? `<p><time datetime="${validDate(post.publishedAt)}">${validDate(post.publishedAt)!.slice(0, 10)}</time></p>` : ''}
      <p>${escapeHtml(view.excerpt || view.subtitle || '')}</p>
      </article></li>`
    }).join('\n')}</ul>` : `<p>${en ? 'New articles coming soon.' : 'Novos artigos em breve.'}</p>`}</main></div>`
}
