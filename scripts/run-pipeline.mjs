import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const baseDir = path.resolve(__dirname, '..')
const args = process.argv.slice(2)

function argNum(flag, def) {
  const i = args.indexOf(flag)
  return i >= 0 ? Math.max(1, Number(args[i + 1]) || def) : def
}

const enrichLimit = argNum('--enrich-limit', 8)
const translateLimit = argNum('--translate-limit', 16)
const skipGdrive = args.includes('--skip-gdrive')
const forceDeploy = args.includes('--deploy')
const skipDeploy = args.includes('--skip-deploy')

function runStep(label, cmd, cmdArgs, options = {}) {
  const started = Date.now()
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      cwd: options.cwd || baseDir,
      env: {...process.env, ...(options.env || {})},
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let out = ''
    let err = ''
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (d) => {
      out += d
      for (const line of d.split(/\r?\n/)) {
        if (line.trim()) console.log(`[${label}] ${line}`)
      }
    })
    child.stderr.on('data', (d) => {
      err += d
      for (const line of d.split(/\r?\n/)) {
        if (line.trim()) console.warn(`[${label}] ${line}`)
      }
    })
    child.on('error', (e) => reject(e))
    child.on('close', (code) => {
      const sec = ((Date.now() - started) / 1000).toFixed(1)
      if (code === 0 || options.allowFail) {
        resolve({label, code, sec, out, err})
      } else {
        reject(new Error(`${label} exited with code ${code} (${sec}s)`))
      }
    })
  })
}

function countBriefFiles() {
  const dir = path.join(baseDir, '简报')
  return fs.readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d-\d{4}\.json$/.test(f)).length
}

function hasDriveToken() {
  const candidates = [
    process.env.GDRIVE_TOKEN_FILE,
    path.join(os.homedir(), '.gemini', 'colab_drive_tokens', 'qq156842063.json'),
    '/mnt/c/Users/15684/.gemini/colab_drive_tokens/qq156842063.json',
  ].filter(Boolean)
  return candidates.some((p) => fs.existsSync(p))
}

const t0 = Date.now()
const timings = []

const s1 = await runStep('fetch', process.execPath, ['scripts/fetch-candidates.mjs'])
timings.push(s1)

const briefBefore = countBriefFiles()
const [s2a, s2b] = await Promise.all([
  runStep('enrich', process.execPath, ['scripts/enrich-zh.mjs', '--limit', String(enrichLimit)]),
  runStep('translate', process.execPath, ['scripts/translate-full.mjs', '--limit', String(translateLimit)]),
])
timings.push(s2a, s2b)

const briefAfter = countBriefFiles()
if (briefAfter > briefBefore) {
  const s2c = await runStep('translate-new', process.execPath, [
    'scripts/translate-full.mjs',
    '--limit',
    String(enrichLimit),
  ])
  timings.push(s2c)
}

const buildEnv = forceDeploy ? {AI_STUDY_FORCE_DIST: '1'} : {}
const s3 = await runStep('build', process.execPath, ['生成.cjs'], {env: buildEnv})
timings.push(s3)

const s4 = await runStep('test', process.execPath, ['scripts/reading.test.mjs'])
timings.push(s4)

if (!skipGdrive && hasDriveToken()) {
  const s5 = await runStep('gdrive', process.execPath, ['scripts/sync-gdrive.mjs'], {allowFail: true})
  timings.push(s5)
}

const previewLocked = fs.existsSync(path.join(baseDir, '仅本地预览'))
if (!skipDeploy && (forceDeploy || !previewLocked)) {
  const cfBin = path.join(baseDir, 'cloudflare', 'node_modules', 'cf', 'bin', 'cf')
  if (forceDeploy && !fs.existsSync(cfBin)) throw Error('缺少 Cloudflare 依赖')
  if (fs.existsSync(cfBin)) {
    const cfDir = path.join(baseDir, 'cloudflare')
    await runStep('cf-test',process.execPath,['test/worker.test.mjs'],{cwd:cfDir})
    await runStep('cf-bindings',process.execPath,['test/check-bindings.mjs'],{cwd:cfDir})
    const s6 = await runStep('cf-deploy', process.execPath, [cfBin,'deploy'], {
      cwd: path.join(baseDir, 'cloudflare'),
      allowFail: false,
    })
    timings.push(s6)
  }
}

const totalSec = ((Date.now() - t0) / 1000).toFixed(1)
console.log(
  `Pipeline finished in ${totalSec}s -> ` +
    timings.map((t) => `${t.label}:${t.sec}s(code=${t.code})`).join(', ')
)
