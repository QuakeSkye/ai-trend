// Only snapshots referenced by published briefs belong in Git.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {base, files, key, read} from './source.mjs'

process.chdir(base)
const snapshots = new Set()
for (const {url} of files().flatMap(read)) {
  const hash = key(url)
  const source = 'cache/read-v3/' + hash + '.src.json'
  if (!fs.existsSync(source)) continue
  const doc = read(source)
  if (doc.url !== url) throw Error('来源地址不一致 ' + source)
  snapshots.add(source)
  if (!/^[0-9a-f]{24}$/.test(doc.articleMdHash)) continue
  const translation = 'cache/full-zh/' + hash + '-' + doc.articleMdHash + '.json'
  if (fs.existsSync(translation)) snapshots.add(translation)
}
if (snapshots.size) execFileSync('git', ['add','-f','--pathspec-from-file=-','--pathspec-file-nul'], {
  input: [...snapshots].join('\0') + '\0'
})
console.log('核对已发表资料快照', snapshots.size)
