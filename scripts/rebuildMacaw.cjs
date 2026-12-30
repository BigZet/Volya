// Восстанавливает корпус ары и три уровня детализации во временной папке.
// Запуск из корня проекта после npm ci в окружении Python 3.12.10 и Node 24.19.0
//   npm install --no-save --package-lock=false meshoptimizer@1.3.0
//   python -m pip install numpy==2.5.3 scipy==1.18.1 Pillow==12.3.0
//   node scripts/rebuildMacaw.cjs
// Для Git нужна история с коммитом 654fa5a3. Без неё можно передать путь
// к исходному GLB. Переменная PYTHON выбирает интерпретатор.
//   node scripts/rebuildMacaw.cjs /path/to/original/scarlet.glb
// Контрольные суммы проверены на Windows x64. Рабочие файлы игры не меняются.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const sourceRevision = '654fa5a30592ddf0901e4ea605ee50658107842a'
const sourceHash = '1e5e0f1c57965df694fdd64cfd3c9433f56ab70d671b415579dda02a5f21ef47'
const expected = {
  'scarlet.glb': '48a9d291eef59699f4e669766e720e4d8a80c78114927ab868bbf75f8d291b25',
  'macaw-lod.glb': '3eeee7c10bc9fe04ed92e01a44806b6532b146d2987a0409da5939b9ae862558'
}
const hash = (data) => createHash('sha256').update(data).digest('hex')
const root = path.resolve(__dirname, '..')
const tools = path.join(__dirname, 'macaw')
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
function original() {
  if (process.argv.length > 3) throw new Error('Ожидается только путь к исходному scarlet.glb.')
  if (process.argv[2]) return fs.readFileSync(process.argv[2])
  // Read the original CC0 Parrot by Grab3D as bytes even in PowerShell.
  return execFileSync('git', ['cat-file', 'blob', sourceRevision + ':public/plumage/scarlet.glb'], {
    cwd: root,
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024
  })
}
function main() {
  const input = original()
  if (hash(input) !== sourceHash)
    throw new Error('Нужен исходный public/plumage/scarlet.glb из ' + sourceRevision + '.')
  require.resolve('three', { paths: [tools] })
  require.resolve('meshoptimizer/simplifier', { paths: [tools] })
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'volya-macaw-'))
  const scratch = path.join(folder, 'stages')
  fs.mkdirSync(scratch)
  console.log('Временная папка', folder)
  fs.writeFileSync(path.join(scratch, 'original.glb'), input)
  const env = {
    ...process.env,
    PYTHONUTF8: '1',
    PYTHONDONTWRITEBYTECODE: '1',
    OPENBLAS_NUM_THREADS: '1',
    OMP_NUM_THREADS: '1'
  }
  const run = (name, ...args) =>
    execFileSync(name.endsWith('.py') ? python : process.execPath, [path.join(tools, name), ...args], {
      cwd: scratch,
      env,
      stdio: 'inherit',
      windowsHide: true
    })
  run('reference.cjs')
  run('body.py')
  run('assemble.cjs')
  // First pass finds bad UVs. Rebuild twice with the growing protection
  // mask. The last check must see a watertight mesh on all four levels.
  for (let pass = 0; pass < 3; pass++) {
    run('levels.cjs')
    if (pass === 2) run('check.py', '--final')
    else run('check.py')
  }
  for (const [name, target] of Object.entries(expected)) {
    const file = path.join(scratch, name)
    const actual = hash(fs.readFileSync(file))
    console.log(name, actual)
    if (actual !== target)
      throw new Error('Не совпала контрольная сумма ' + name + '. Проверьте версии зависимостей.')
  }
  for (const name of Object.keys(expected)) fs.copyFileSync(path.join(scratch, name), path.join(folder, name))
  console.log('Оба файла проверены и сохранены в', folder)
}
main()
