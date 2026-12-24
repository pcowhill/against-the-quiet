import { execFileSync } from 'node:child_process'
import { existsSync, cpSync, writeFileSync, rmSync } from 'node:fs'
const id = process.argv[2]
if (!/^\d{3}$/.test(id)) throw Error('Use npm run archive -- 002')
const dest = 'public/prototypes/' + id
if (existsSync(dest)) throw Error('Archive exists')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
if (git('status', '--porcelain')) throw Error('Commit the release before archiving')
const sha = git('rev-parse', 'HEAD')
execFileSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, BASE_PATH: './', VITE_ARCHIVE: 'archive-' + id },
})
// Only the generated build is touched here. Never nest the gallery or older builds.
rmSync('dist/prototypes', { recursive: true, force: true })
cpSync('dist', dest, { recursive: true, errorOnExist: true, force: false })
writeFileSync(dest + '/REVISION', sha + '\n')
console.log('Frozen', id, sha, '• update gallery, rebuild and verify before committing')
