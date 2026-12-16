import {source, files, read, key, cache, pool} from './source.mjs'
import path from 'node:path'
import fs from 'node:fs'

const items = files().flatMap(read)
let updated = 0
let withImages = 0
let totalImages = 0
let failed = 0

await pool(items, 5, async (r) => {
  const file = path.join(cache, key(r.url) + '.src.json')
  try {
    const old = fs.existsSync(file) ? read(file) : null
    const needRefresh = !old || !old.articleMd || !old.articleMdHash || (old.images || []).some((img) => img.id === undefined)
    const doc = needRefresh ? await source(r.url, true, true) : old
    if (needRefresh) updated++
    if (doc.images?.length) {
      withImages++
      totalImages += doc.images.length
    }
  } catch (e) {
    failed++
    console.warn('SKIP', r.id, e.message.split('\n')[0].slice(0, 80))
  }
})

console.log({total: items.length, updated, withImages, totalImages, failed})
