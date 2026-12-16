const {sameArticle, cleanArticle, visibleImages} = require('./article-content.cjs')
const md = require('markdown-it')({html: false, breaks: true}).disable('image')
const {createHash} = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

md.validateLink = (url) => /^https?:\/\//i.test(url)
const renderLink = md.renderer.rules.link_open
md.renderer.rules.link_open = (tokens, i, opt, env, self) => {
  tokens[i].attrSet('target', '_blank')
  tokens[i].attrSet('rel', 'noopener noreferrer')
  return renderLink ? renderLink(tokens, i, opt, env, self) : self.renderToken(tokens, i, opt)
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isSafeImageUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\//i.test(url) &&
    !/[?&](token|key|sig|signature|x-amz-signature)=/i.test(url)
  )
}

function renderFigureHtml(img) {
  if (!img || !isSafeImageUrl(img.url)) return ''
  const url = escapeHtml(img.url)
  const caption = escapeHtml(img.caption || img.alt || '原文配图')
  const alt = escapeHtml(img.alt || img.caption || '原文配图')
  return (
    `<figure class="article-fig">` +
    `<button type="button" class="fig-zoom-btn" data-zoom-src="${url}" data-zoom-caption="${caption}" aria-label="点击放大查看：${alt}" title="点击放大查看">` +
    `<img src="${url}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('figure').classList.add('img-err')">` +
    `</button>` +
    `<figcaption>${caption}</figcaption>` +
    `<div class="img-fallback">原站防盗链或网络受限，未能直连加载 · <a href="${url}" target="_blank" rel="noopener noreferrer">新窗口查看原图 ↗</a></div>` +
    `</figure>`
  )
}

exports.format = (text) =>
  md
    .render(
      String(text || '')
        .replace(/^(\|[^\n]+\|)\n(?=[^|\n])/gm, '$1\n\n')
        .replace(/^【(.+)】$/gm, '\n### $1\n')
    )
    .replace(/<table>/g, '<table class="reading-data">')

exports.formatWithImages = (mdText, images = [], options = {}) => {
  const safeImages = (images || []).filter((x) => isSafeImageUrl(x?.url))
  const byId = new Map()
  safeImages.forEach((img, idx) => {
    byId.set(Number(img.id) || idx + 1, img)
  })

  const raw = String(mdText || '')
  const hasMarkers = /\[\[IMG:\d+\]\]/.test(raw)
  const tokenized = raw.replace(/\[\[IMG:(\d+)\]\]/g, (_, idStr) => `\n\n@@FIG_TOKEN_${idStr}@@\n\n`)
  let html = exports.format(tokenized)

  const usedIds = new Set()
  html = html.replace(/(?:<p>\s*)?@@FIG_TOKEN_(\d+)@@(?:\s*<\/p>)?/g, (_, idStr) => {
    const id = Number(idStr)
    const img = byId.get(id)
    if (!img) return ''
    usedIds.add(id)
    return renderFigureHtml(img)
  })

  if (!hasMarkers && options.matchFigureRefs && safeImages.length > 0) {
    html = html.replace(/<p>([\s\S]*?)<\/p>/g, (fullP, inner) => {
      const refs = [...inner.matchAll(/(?:图|Figure|Fig\.?)\s*(\d+)/gi)]
      if (!refs.length) return fullP
      let figsHtml = ''
      for (const m of refs) {
        const idx = Number(m[1])
        const img = byId.get(idx) || safeImages[idx - 1]
        if (img) {
          const id = Number(img.id) || idx
          if (!usedIds.has(id)) {
            usedIds.add(id)
            figsHtml += renderFigureHtml(img)
          }
        }
      }
      return figsHtml ? fullP + figsHtml : fullP
    })

    if (usedIds.size === 0) {
      const firstFig = renderFigureHtml(safeImages[0])
      if (firstFig) {
        if (html.includes('</h3>')) {
          html = html.replace('</h3>', '</h3>' + firstFig)
        } else {
          html = firstFig + html
        }
      }
    }
  }

  return html
}

exports.loadFullTranslation = (url, doc) => {
  const hash = createHash('sha256').update(url).digest('hex').slice(0, 24)
  const fullDir = path.join(__dirname, '../cache/full-zh')
  if (!fs.existsSync(fullDir)) return null

  if (doc?.url !== url || !sameArticle(doc.text, doc.articleMd)) return null
  const digest = createHash('sha256').update(doc.articleMd).digest('hex').slice(0, 24)
  if (doc.articleMdHash !== digest) return null
  const file = path.join(fullDir, hash + '-' + digest + '.json')
  if (!fs.existsSync(file)) return null
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (parsed.url !== url || parsed.articleMdHash !== digest || !parsed.translatedMd?.trim()) return null
  const translatedMd = cleanArticle(url, parsed.translatedMd)
  const images = visibleImages(parsed.images ?? doc.images, translatedMd)
  return {...parsed, translatedMd, images}
}

exports.layout = (r) => {
  const hash = createHash('sha256').update(r.url).digest('hex').slice(0, 24)
  const file = path.join(__dirname, '../cache/read-v3', hash + '.src.json')
  const doc = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  const fullDoc = exports.loadFullTranslation(r.url, doc)
  const rawImages = fullDoc ? fullDoc.images : doc.url === r.url && sameArticle(doc.text, doc.articleMd) ? doc.images || [] : []
  const images = rawImages.filter((x) => isSafeImageUrl(x?.url))

  const formatted = exports.formatWithImages(r.zh, images, {matchFigureRefs: true})
  const fullHtml = fullDoc?.translatedMd ? exports.formatWithImages(fullDoc.translatedMd, images) : ''
  const fullChars = fullDoc?.translatedMd ? fullDoc.translatedMd.replace(/\[\[IMG:\d+\]\]/g, '').trim().length : 0

  return {...r, images, formatted, fullHtml, fullChars}
}
