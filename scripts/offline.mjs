// Version the offline cache from the actual build, including unhashed public files.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.endsWith('.woff'))
  .filter((f) => !f.parentPath.replaceAll('\\', '/').includes('dist/prototypes'))
  .map((f) => f.parentPath.replaceAll('\\', '/').replace(/^dist/, '') + '/' + f.name)
  .sort()
const hash = createHash('sha256')
const template = readFileSync('scripts/sw.template.js', 'utf8')
hash.update(template)
for (const path of files) hash.update(path).update(readFileSync('dist' + path))
writeFileSync(
  'dist/sw.js',
  template
    .replace('__HASH__', hash.digest('hex').slice(0, 16))
    .replace('__FILES__', JSON.stringify(files.map((f) => '.' + f))),
)
