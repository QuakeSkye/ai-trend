import {execFileSync} from 'node:child_process'
const bindings = JSON.parse(execFileSync(process.execPath, ['node_modules/cf/bin/cf','workers','secrets','list','--worker','ai-study'], {
  encoding:'utf8', windowsHide:true
}))
const names = new Set(bindings.map(item => item.name))
const missing = ['ADMIN_LOGIN_PATH','ADMIN_USERNAME','ADMIN_PASSWORD'].filter(name => !names.has(name))
if (missing.length) {
  console.error('已停止发布，线上缺少登录配置 ' + missing.join(', '))
  process.exitCode = 1
} else console.log('管理员登录配置已就绪')
