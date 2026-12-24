import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['scripts/balance.ts'],
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
  define: { 'import.meta.env.VITE_ARCHIVE': 'undefined' },
})
await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
