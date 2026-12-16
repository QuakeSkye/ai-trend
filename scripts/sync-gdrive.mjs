import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import {createHash, randomUUID} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {base, env, proxy, curl, pool} from './source.mjs'

const execFileAsync = promisify(execFile)
const FOLDER_NAME = 'AI-Lab-Knowledge'
const MAP_FILE = path.join(base, '.gdrive-sync.json')
const ZIP_TARGET = path.join(base, 'cache', 'AI-Lab-完整学习包.zip')
const SECRET_RE = /AQ\.[A-Za-z0-9_-]{32,}|AIza[A-Za-z0-9_-]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY|"refresh_token"/

function resolveTokenFile() {
  const candidates = [
    process.env.GDRIVE_TOKEN_FILE,
    env.GDRIVE_TOKEN_FILE,
    path.join(os.homedir(), '.gemini', 'colab_drive_tokens', 'qq156842063.json'),
    '/mnt/c/Users/15684/.gemini/colab_drive_tokens/qq156842063.json',
  ].filter(Boolean)
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  throw Error('未找到 Google Drive OAuth token 文件（expected ~/.gemini/colab_drive_tokens/qq156842063.json）')
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return (c ^ 0xffffffff) >>> 0
}

function dosDateTime(date) {
  const d = new Date(date.getTime() + 28800000)
  const year = Math.max(1980, d.getUTCFullYear()) - 1980
  const dosDate = (year << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate()
  const dosTime = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1)
  return {dosDate, dosTime}
}

function buildZipArchive(entries, outPath) {
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const entry of entries) {
    const raw = fs.readFileSync(entry.fullPath)
    if (SECRET_RE.test(raw.toString('utf8'))) {
      throw Error('安全检查拦截：发现疑似凭据 -> ' + entry.rel)
    }
    const nameBuf = Buffer.from(entry.rel, 'utf8')
    const compressed = zlib.deflateRawSync(raw, {level: 6})
    const crc = crc32(raw)
    const {dosDate, dosTime} = dosDateTime(fs.statSync(entry.fullPath).mtime)

    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0)
    lh.writeUInt16LE(20, 4)
    lh.writeUInt16LE(0x0800, 6)
    lh.writeUInt16LE(8, 8)
    lh.writeUInt16LE(dosTime, 10)
    lh.writeUInt16LE(dosDate, 12)
    lh.writeUInt32LE(crc, 14)
    lh.writeUInt32LE(compressed.length, 18)
    lh.writeUInt32LE(raw.length, 22)
    lh.writeUInt16LE(nameBuf.length, 26)
    lh.writeUInt16LE(0, 28)

    localParts.push(lh, nameBuf, compressed)

    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0)
    ch.writeUInt16LE(20, 4)
    ch.writeUInt16LE(20, 6)
    ch.writeUInt16LE(0x0800, 8)
    ch.writeUInt16LE(8, 10)
    ch.writeUInt16LE(dosTime, 12)
    ch.writeUInt16LE(dosDate, 14)
    ch.writeUInt32LE(crc, 16)
    ch.writeUInt32LE(compressed.length, 20)
    ch.writeUInt32LE(raw.length, 24)
    ch.writeUInt16LE(nameBuf.length, 28)
    ch.writeUInt16LE(0, 30)
    ch.writeUInt16LE(0, 32)
    ch.writeUInt16LE(0, 34)
    ch.writeUInt16LE(0, 36)
    ch.writeUInt32LE(0, 38)
    ch.writeUInt32LE(offset, 42)

    centralParts.push(ch, nameBuf)
    offset += lh.length + nameBuf.length + compressed.length
  }

  const centralBuf = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  const tmp = outPath + '.' + randomUUID() + '.tmp'
  fs.mkdirSync(path.dirname(outPath), {recursive: true})
  fs.writeFileSync(tmp, Buffer.concat([...localParts, centralBuf, eocd]))
  fs.renameSync(tmp, outPath)
  return {count: entries.length, bytes: fs.statSync(outPath).size}
}

function collectPackageEntries() {
  const entries = []
  const topNames = ['开始学习.html', '面试题库.json', '面试专题.json', '学习地图.md', '跟谁学.md', 'AI.opml']
  for (const name of topNames) {
    const p = path.join(base, name)
    if (fs.existsSync(p)) entries.push({rel: name, fullPath: p})
  }
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return
    for (const ent of fs.readdirSync(dir, {withFileTypes: true})) {
      const fullPath = path.join(dir, ent.name)
      if (ent.isSymbolicLink()) continue
      if (ent.isDirectory()) walk(fullPath)
      else if (/\.(md|json)$/i.test(ent.name)) {
        const rel = path.relative(base, fullPath).replace(/\\/g, '/')
        entries.push({rel, fullPath})
      }
    }
  }
  for (const sub of ['简报', '本地精读', '知识库', '日报']) walk(path.join(base, sub))
  return entries.sort((a, b) => a.rel.localeCompare(b.rel))
}

async function runCurl(args) {
  const fullArgs = ['-sS', '--max-time', '90', ...(proxy ? ['-x', proxy] : []), ...args]
  const {stdout} = await execFileAsync(curl, fullArgs, {maxBuffer: 16 * 1024 * 1024, windowsHide: true, encoding: 'utf8'})
  return stdout
}

async function refreshAccessToken(tokenPath) {
  const t = JSON.parse(fs.readFileSync(tokenPath, 'utf8'))
  const body =
    'client_id=' +
    encodeURIComponent(t.client_id) +
    '&client_secret=' +
    encodeURIComponent(t.client_secret) +
    '&refresh_token=' +
    encodeURIComponent(t.refresh_token) +
    '&grant_type=refresh_token'
  const tmpBody = path.join(os.tmpdir(), 'gd-tok-' + randomUUID() + '.txt')
  fs.writeFileSync(tmpBody, body, {mode: 0o600})
  try {
    const raw = await runCurl(['-X', 'POST', t.token_uri || 'https://oauth2.googleapis.com/token', '--data-binary', '@' + tmpBody])
    const res = JSON.parse(raw)
    if (!res.access_token) throw Error('OAuth 刷新失败: ' + (res.error_description || res.error || 'unknown'))
    return res.access_token
  } finally {
    if (fs.existsSync(tmpBody)) fs.unlinkSync(tmpBody)
  }
}

function mimeFor(filePath) {
  if (filePath.endsWith('.html')) return 'text/html'
  if (filePath.endsWith('.md')) return 'text/markdown'
  if (filePath.endsWith('.json')) return 'application/json'
  if (filePath.endsWith('.zip')) return 'application/zip'
  return 'application/octet-stream'
}

async function driveJson(token, method, url, bodyObj = null) {
  let tmp
  const args = ['-X', method, '-H', '@-']
  let headerTxt = 'Authorization: Bearer ' + token + '\n'
  if (bodyObj !== null) {
    tmp = path.join(os.tmpdir(), 'gd-req-' + randomUUID() + '.json')
    fs.writeFileSync(tmp, JSON.stringify(bodyObj), {mode: 0o600})
    headerTxt += 'Content-Type: application/json\n'
    args.push('--data-binary', '@' + tmp)
  }
  args.push(url)
  const fullArgs = ['-sS', '--max-time', '60', ...(proxy ? ['-x', proxy] : []), ...args]
  try {
    const res = await new Promise((resolve, reject) => {
      const p = execFile(curl, fullArgs, {maxBuffer: 16 * 1024 * 1024, windowsHide: true, encoding: 'utf8'}, (err, stdout) => {
        if (err) return reject(err)
        resolve(stdout)
      })
      p.stdin.on('error', () => {})
      p.stdin.end(headerTxt)
    })
    const parsed = JSON.parse(res)
    if (parsed.error) throw Error(`Drive API ${parsed.error.code}: ${parsed.error.message}`)
    return parsed
  } finally {
    if (tmp && fs.existsSync(tmp)) fs.unlinkSync(tmp)
  }
}

async function uploadOrUpdateFile(token, {existingId, parentId, name, localPath}) {
  const mime = mimeFor(localPath)
  const tmpBody = path.join(os.tmpdir(), 'gd-up-' + randomUUID() + '.bin')
  let contentType
  if (existingId) {
    contentType = mime
    fs.copyFileSync(localPath, tmpBody)
  } else {
    const boundary = 'AILabBoundary' + randomUUID().replace(/-/g, '')
    contentType = `multipart/related; boundary=${boundary}`
    const meta = JSON.stringify({name, parents: [parentId]})
    const fileBytes = fs.readFileSync(localPath)
    const head = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,
      'utf8'
    )
    const tail = Buffer.from(`\r\n--${boundary}--`, 'utf8')
    fs.writeFileSync(tmpBody, Buffer.concat([head, fileBytes, tail]))
  }

  const endpoint = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media&fields=id,name,md5Checksum,size`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,md5Checksum,size`
  const method = existingId ? 'PATCH' : 'POST'
  const fullArgs = [
    '-sS',
    '--max-time',
    '120',
    ...(proxy ? ['-x', proxy] : []),
    '-X',
    method,
    '-H',
    '@-','-H',
    'Content-Type: ' + contentType,
    '--data-binary',
    '@' + tmpBody,
    endpoint,
  ]
  try {
    const raw = await new Promise((resolve, reject) => {
      const p = execFile(curl, fullArgs, {maxBuffer: 8 * 1024 * 1024, windowsHide: true, encoding: 'utf8'}, (err, stdout) => {
        if (err) return reject(err)
        resolve(stdout)
      })
      p.stdin.on('error', () => {})
      p.stdin.end('Authorization: Bearer ' + token + '\n')
    })
    const parsed = JSON.parse(raw)
    if (parsed.error) throw Error(`Drive upload ${parsed.error.code}: ${parsed.error.message}`)
    return parsed
  } finally {
    if (fs.existsSync(tmpBody)) fs.unlinkSync(tmpBody)
  }
}

async function listFolderChildren(token, folderId) {
  const map = new Map()
  let pageToken = ''
  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`)
    const url =
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name,mimeType,md5Checksum)&pageSize=1000` +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '')
    const res = await driveJson(token, 'GET', url)
    for (const f of res.files || []) {
      map.set(f.name + '|' + (f.mimeType === 'application/vnd.google-apps.folder' ? 'dir' : 'file'), f)
    }
    pageToken = res.nextPageToken || ''
  } while (pageToken)
  return map
}

async function resolveRootFolder(token, savedId) {
  if (savedId) {
    try {
      const f = await driveJson(token, 'GET', `https://www.googleapis.com/drive/v3/files/${savedId}?fields=id,name,mimeType,trashed`)
      if (f?.id && !f.trashed && f.mimeType === 'application/vnd.google-apps.folder') return f.id
    } catch {}
  }
  const q = encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)
  const found = await driveJson(token, 'GET', `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`)
  if (found.files?.[0]?.id) return found.files[0].id
  const created = await driveJson(token, 'POST', 'https://www.googleapis.com/drive/v3/files?fields=id,name', {
    name: FOLDER_NAME,
    mimeType: 'application/vnd.google-apps.folder',
  })
  return created.id
}

async function ensureSubfolder(token, parentId, name, childrenCache) {
  let children = childrenCache.get(parentId)
  if (!children) {
    children = await listFolderChildren(token, parentId)
    childrenCache.set(parentId, children)
  }
  const existing = children.get(name + '|dir')
  if (existing) return existing.id
  const created = await driveJson(token, 'POST', 'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType', {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentId],
  })
  children.set(name + '|dir', created)
  return created.id
}

function md5File(p) {
  return createHash('md5').update(fs.readFileSync(p)).digest('hex')
}

export async function main() {
  const pkgEntries = collectPackageEntries()
  const zipInfo = buildZipArchive(pkgEntries, ZIP_TARGET)
  console.log(`Packed ${zipInfo.count} files (${zipInfo.bytes} bytes) -> ${path.basename(ZIP_TARGET)}`)

  const token = await refreshAccessToken(resolveTokenFile())
  const saved = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {}
  const rootId = await resolveRootFolder(token, saved.folderId)
  const childrenCache = new Map()
  const folderIds = {'': rootId}

  const syncTargets = []
  const topFiles = ['开始学习.html', '面试精读.md', '近30天.md', '学习地图.md', '索引.md', '资料索引.md', '面试题库.json', '跟谁学.md']
  for (const name of topFiles) {
    const fullPath = path.join(base, name)
    if (fs.existsSync(fullPath)) syncTargets.push({dirRel: '', name, fullPath})
  }
  syncTargets.push({dirRel: '', name: 'AI-Lab-完整学习包.zip', fullPath: ZIP_TARGET})

  for (const e of pkgEntries) {
    if (!e.rel.includes('/')) continue
    const parts = e.rel.split('/')
    const name = parts.pop()
    syncTargets.push({dirRel: parts.join('/'), name, fullPath: e.fullPath})
  }

  const uniqueDirs = [...new Set(syncTargets.map((t) => t.dirRel).filter(Boolean))].sort(
    (a, b) => a.split('/').length - b.split('/').length
  )
  for (const dirRel of uniqueDirs) {
    const parts = dirRel.split('/')
    let curParent = rootId
    let acc = ''
    for (const seg of parts) {
      acc = acc ? acc + '/' + seg : seg
      if (!folderIds[acc]) {
        folderIds[acc] = await ensureSubfolder(token, curParent, seg, childrenCache)
      }
      curParent = folderIds[acc]
    }
  }

  for (const fid of new Set(Object.values(folderIds))) {
    if (!childrenCache.has(fid)) {
      childrenCache.set(fid, await listFolderChildren(token, fid))
    }
  }

  let uploaded = 0
  let updated = 0
  let skipped = 0
  let failed = 0
  const fileMap = {}

  await pool(syncTargets, 4, async (t) => {
    const parentId = folderIds[t.dirRel]
    const children = childrenCache.get(parentId)
    const remote = children.get(t.name + '|file')
    const localMd5 = md5File(t.fullPath)
    const relKey = t.dirRel ? `${t.dirRel}/${t.name}` : t.name

    if (remote && remote.md5Checksum === localMd5) {
      skipped++
      fileMap[relKey] = remote.id
      return
    }

    let lastErr
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await uploadOrUpdateFile(token, {
          existingId: remote?.id || '',
          parentId,
          name: t.name,
          localPath: t.fullPath,
        })
        if (remote?.id) updated++
        else uploaded++
        fileMap[relKey] = res.id
        return
      } catch (e) {
        lastErr = e
        if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 1200))
      }
    }
    failed++
    console.warn('GDrive sync error:', relKey, lastErr?.message || 'unknown')
  })

  fs.writeFileSync(MAP_FILE, JSON.stringify({folderId: rootId, updatedAt: new Date().toISOString(), folders: folderIds, files: fileMap}, null, 2) + '\n')
  console.log({folderId: rootId, totalTargets: syncTargets.length, uploaded, updated, skipped, failed})
  if (failed > 0) process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main()
}
