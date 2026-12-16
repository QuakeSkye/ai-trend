import {parseHTML} from 'linkedom'
import {Readability} from '@mozilla/readability'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

export const base = fileURLToPath(new URL('../', import.meta.url))
export const cache = path.join(base, 'cache', 'read-v3')
fs.mkdirSync(cache, {recursive: true})

export const env = fs.existsSync(path.join(base, '.env'))
  ? Object.fromEntries(
      fs
        .readFileSync(path.join(base, '.env'), 'utf8')
        .split(/\r?\n/)
        .filter((l) => /^\w+=/.test(l))
        .map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()])
    )
  : {}

export const proxy = process.env.HTTPS_PROXY || env.HTTPS_PROXY || env.HTTP_PROXY || ''
export const curl = process.platform === 'win32' ? 'curl.exe' : 'curl'
export const key = (url) => createHash('sha256').update(url).digest('hex').slice(0, 24)
export const files = () =>
  fs
    .readdirSync(path.join(base, '简报'))
    .filter((n) => /^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(n))
    .map((n) => path.join(base, '简报', n))
export const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
export const save = (p, o) => {
  fs.writeFileSync(p + '.tmp', JSON.stringify(o, null, 2) + '\n')
  fs.renameSync(p + '.tmp', p)
}
export async function pool(xs, n, fn) {
  let i = 0
  await Promise.all(
    Array.from({length: n}, async () => {
      while (i < xs.length) await fn(xs[i++])
    })
  )
}

async function get(url) {
  if (!/^https:\/\//i.test(url)) throw Error('非 HTTPS')
  const args = [
    '-fsSL',
    '--proto',
    '=https',
    '--compressed',
    '--max-time',
    '22',
    '-H',
    'Accept-Language: en-US,en;q=0.9',
    '-A',
    'AI-Lab-Reader/3.0',
    ...(proxy ? ['-x', proxy] : []),
    '--',
    url,
  ]
  return (await promisify(execFile)(curl, args, {maxBuffer: 12582912, windowsHide: true, encoding: 'utf8'})).stdout
}

const clean = (s) => String(s || '').replace(/[ \t\r\n]+/g, ' ').trim()

function pickBestSrcset(srcset) {
  if (!srcset) return ''
  let bestUrl = ''
  let bestW = -1
  for (const part of String(srcset).split(',')) {
    const seg = part.trim()
    if (!seg) continue
    const pieces = seg.split(/\s+/)
    const candidate = pieces[0]
    const wMatch = (pieces[1] || '').match(/^(\d+)w$/i)
    const w = wMatch ? Number(wMatch[1]) : 0
    if (w >= bestW) {
      bestW = w
      bestUrl = candidate
    }
  }
  return bestUrl
}

function pickImageUrl(el, baseUrl, seenUrls) {
  if (!el || el.closest('header,nav,aside,footer,a[rel=author],[class*="related"],[class*="recommend"],[class*="author"],[class*="avatar"]')) {
    return null
  }
  const alt = clean(el.getAttribute('alt') || '')
  const cls = clean(el.getAttribute('class') || '')
  const pictureSource = el.closest('picture')?.querySelector('source[srcset]')?.getAttribute('srcset') || ''
  const raw =
    el.getAttribute('data-src') ||
    el.getAttribute('data-original') ||
    el.getAttribute('data-lazy-src') ||
    pickBestSrcset(el.getAttribute('srcset')) ||
    pickBestSrcset(pictureSource) ||
    el.getAttribute('src') ||
    ''
  if (!raw || raw.startsWith('data:')) return null
  if (/avatar|cdn-avatars|\/avatars\/|logo|icon|badge|gravatar|tracking|pixel\.gif|emoji|favicon|fill-3\d\d|thumbnail/i.test(raw + ' ' + alt + ' ' + cls)) {
    return null
  }
  const wNum = Number(el.getAttribute('width'))
  const hNum = Number(el.getAttribute('height'))
  if ((wNum > 0 && wNum < 100) || (hNum > 0 && hNum < 100)) return null

  const inFigure = Boolean(el.closest('figure'))
  if (!inFigure) {
    const looksLikeContentPath = /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(raw) || /figure|chart|diagram|blog-assets|mdx-assets|media|images|uploads/i.test(raw)
    if (!alt && (/\.svg(\?|$)/i.test(raw) || !looksLikeContentPath)) return null
    if (alt.length < 4 && !(wNum >= 200) && !looksLikeContentPath) return null
  }

  try {
    const u = new URL(raw, baseUrl)
    if (
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      u.href.length > 1800 ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) ||
      /\.(local|internal|localhost)$/.test(u.hostname) ||
      /[?&](token|key|sig|signature|x-amz-signature)=/i.test(u.search) ||
      seenUrls.has(u.href)
    ) {
      return null
    }
    const figCap = clean(el.closest('figure')?.querySelector('figcaption')?.textContent || '')
    const caption = (figCap || alt).slice(0, 500)
    return {url: u.href, alt: alt.slice(0, 500), caption}
  } catch {
    return null
  }
}

export function extract(html, url = 'https://example.com/') {
  const {document: d} = parseHTML(html)
  const title = clean(d.querySelector('h1')?.textContent || d.title || '')
  if (/just a moment|access denied|captcha|verify you are human|not found|attention required|blocked request/i.test(title)) {
    throw Error('非正文页')
  }
  for (const el of d.querySelectorAll('style,script,noscript,svg,nav,footer,aside,form,iframe,button,.comments,.sidebar,.post-footer,.related-articles,[role=navigation]')) {
    el.remove()
  }
  let root =
    d.querySelector('.article-body,.article-content,.post-content,.blog-content,.body.markup,.doc-content,.entry-content,article .prose,.markdown-body,article') ||
    d.querySelector('main')
  if (!root || clean(root.textContent).length < 400) {
    const safe = d.cloneNode(true)
    let p
    try {
      p = new Readability(safe, {charThreshold: 180}).parse()
    } catch {}
    if (p?.content && p.textContent.length > (root?.textContent.length || 0)) {
      root = parseHTML('<html><body>' + p.content + '</body></html>').document.body
    }
  }
  if (!root) throw Error('无独立正文')

  const rows = []
  const images = []
  const seenUrls = new Set()
  const imgIdByEl = new Map()

  for (const el of root.querySelectorAll('img')) {
    if (images.length >= 32) break
    const picked = pickImageUrl(el, url, seenUrls)
    if (!picked) continue
    seenUrls.add(picked.url)
    const entry = {id: images.length + 1, ...picked}
    images.push(entry)
    imgIdByEl.set(el, entry.id)
  }

  for (const el of root.querySelectorAll('h1,h2,h3,h4,h5,p,li,pre,tr,blockquote,figcaption,dt,dd,img[alt]')) {
    if (el.matches('img')) {
      const alt = clean(el.getAttribute('alt'))
      if (alt.length >= 30 && !rows.includes('图像说明 · ' + alt)) rows.push('图像说明 · ' + alt)
      continue
    }
    if (el.closest('tr,pre') && !el.matches('tr,pre')) continue
    if (el.matches('blockquote,li,dd') && el.querySelector('p,pre,li')) continue
    let t = el.matches('tr') ? [...el.querySelectorAll('td,th')].map((x) => clean(x.textContent)).join(' | ') : clean(el.textContent)
    if (!t || t === rows.at(-1) || /^copy (link|code)$/i.test(t)) continue
    if (/^h[1-5]$/i.test(el.tagName)) t = '## ' + t
    rows.push(t)
  }

  const text = rows.join('\n')
  if (text.length < 250 || /enable javascript to (run|continue)|sign in to continue reading|this post is for paid subscribers/i.test(text)) {
    throw Error('正文不足或访问受限')
  }

  const mdBlocks = []
  const emittedNodes = new Set()
  const pushBlock = (b) => {
    const s = String(b || '').trim()
    if (!s) return
    if (mdBlocks.at(-1) === s) return
    mdBlocks.push(s)
  }

  for (const el of root.querySelectorAll('h1,h2,h3,h4,h5,p,li,pre,table,blockquote,figure,img')) {
    if (emittedNodes.has(el)) continue
    if (el.closest('pre,table') && !el.matches('pre,table')) continue
    if (el.closest('figure') && !el.matches('figure')) continue

    if (el.matches('figure')) {
      const figs = [...el.querySelectorAll('img')]
      let hasAnyImg = false
      for (const imgEl of figs) {
        emittedNodes.add(imgEl)
        const id = imgIdByEl.get(imgEl)
        if (id) {
          pushBlock(`[[IMG:${id}]]`)
          hasAnyImg = true
        }
      }
      const capEl = el.querySelector('figcaption')
      if (capEl) {
        emittedNodes.add(capEl)
        const cap = clean(capEl.textContent)
        if (cap && hasAnyImg) pushBlock(`> 图注：${cap}`)
      }
      continue
    }

    if (el.matches('img')) {
      const id = imgIdByEl.get(el)
      if (id) pushBlock(`[[IMG:${id}]]`)
      continue
    }

    if (el.matches('pre')) {
      const rawCode = String(el.textContent || '').replace(/^\n+|\n+$/g, '')
      if (rawCode && !/^copy (link|code)$/i.test(rawCode.trim())) {
        pushBlock('```\n' + rawCode + '\n```')
      }
      continue
    }

    if (el.matches('table')) {
      const trs = [...el.querySelectorAll('tr')]
      const tableLines = []
      trs.forEach((tr, idx) => {
        const cells = [...tr.querySelectorAll('th,td')].map((c) => clean(c.textContent).replace(/\|/g, '\\|'))
        if (!cells.length || cells.every((c) => !c)) return
        tableLines.push('| ' + cells.join(' | ') + ' |')
        if (idx === 0) {
          tableLines.push('| ' + cells.map(() => '---').join(' | ') + ' |')
        }
      })
      if (tableLines.length) pushBlock(tableLines.join('\n'))
      continue
    }

    if (el.matches('blockquote,li') && el.querySelector('p,pre,li,blockquote')) {
      continue
    }

    const t = clean(el.textContent)
    if (el.matches('p')) {
      if (t && !/^copy (link|code)$/i.test(t)) pushBlock(t)
      for (const childImg of el.querySelectorAll('img')) {
        emittedNodes.add(childImg)
        const id = imgIdByEl.get(childImg)
        if (id) pushBlock(`[[IMG:${id}]]`)
      }
      continue
    }

    if (!t || /^copy (link|code)$/i.test(t)) continue
    if (/^h[1-5]$/i.test(el.tagName)) {
      const lv = Math.min(4, Math.max(2, Number(el.tagName.slice(1))))
      pushBlock('#'.repeat(lv) + ' ' + t)
    } else if (el.matches('li')) {
      pushBlock('- ' + t)
    } else if (el.matches('blockquote')) {
      pushBlock('> ' + t)
    }
  }

  const articleMd = mdBlocks.join('\n\n') || text
  return {title, text, images, articleMd}
}

export async function source(url, refresh = false, preserveLegacyText = false) {
  const file = path.join(cache, key(url) + '.src.json')
  const existing = fs.existsSync(file) ? read(file) : null
  if (!refresh && existing && existing.articleMd) return existing
  let a
  let fetchedBy = 'local-readability'
  const hn = url.match(/^https:\/\/news\.ycombinator\.com\/item\?id=(\d+)$/)
  if (hn) {
    const item = async (id) => JSON.parse(await get('https://hacker-news.firebaseio.com/v0/item/' + id + '.json'))
    const c = await item(hn[1])
    if (!c?.text) throw Error('评论缺失')
    const parent = c.parent ? await item(c.parent) : {}
    const plain = (h) => clean(parseHTML('<div>' + h + '</div>').document.querySelector('div').textContent)
    const bodyText =
      '讨论背景（上级留言或标题）\n' + plain(parent?.text || parent?.title || '') + '\n评论作者 ' + c.by + '\n' + plain(c.text)
    a = {
      title: 'Hacker News · ' + c.by,
      text: bodyText,
      images: [],
      articleMd: bodyText,
    }
    fetchedBy = 'hn-api'
  } else {
    try {
      a = extract(await get(url), url)
    } catch (localErr) {
      const secret = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY
      if (process.env.GEMINI_URL_CONTEXT_FALLBACK === '0' || !secret) {
        throw localErr
      }
      try {
        const {fetchUrlContext} = await import('./gemini.mjs')
        const fb = await fetchUrlContext(url)
        if (!fb.text || fb.text.length < 250 || /enable javascript to (run|continue)|sign in to continue reading|this post is for paid subscribers/i.test(fb.text)) {
          throw Error('URL Context 正文受限')
        }
        a = {
          title: fb.title || existing?.title || url,
          text: fb.text,
          images: [],
          articleMd: fb.articleMd,
        }
        fetchedBy = 'gemini-url-context'
      } catch (fbErr) {
        const localReason = String(localErr.message || '').trim().split(/\r?\n/).filter(Boolean).pop() || '本地抓取失败'
        throw Error(`${localReason}（url_context 兜底失败: ${fbErr.message}）`)
      }
    }
  }

  const text = preserveLegacyText && existing?.text ? existing.text : a.text
  const hash = preserveLegacyText && existing?.hash ? existing.hash : key(text)
  const obj = {
    title: existing?.title && preserveLegacyText ? existing.title : a.title,
    text,
    images: a.images || [],
    articleMd: a.articleMd || a.text,
    articleMdHash: key(a.articleMd || a.text),
    fetchedBy,
    url,
    hash,
    at: new Date().toISOString(),
  }
  save(file, obj)
  return obj
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await pool(files().flatMap(read), 6, async (r) => {
    try {
      const a = await source(r.url)
      console.log(r.id, a.text.length, (a.images || []).length, a.text.slice(0, 38))
    } catch (e) {
      console.log('FAIL', r.id, e.code || e.message.slice(0, 40))
    }
  })
}
