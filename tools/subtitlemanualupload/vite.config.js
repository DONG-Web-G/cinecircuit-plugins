import { defineConfig } from 'vite'
import * as icons from '@mdi/js'
import vue from '@vitejs/plugin-vue'
import runtime from './cc-vue.json'
import { writeFileSync } from 'node:fs'

// CC supplies the Vue runtime. Bundle neither a second Vue nor global Vuetify styles.
export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'cinecircuit-single-module',
      enforce: 'post',
      generateBundle(_, bundle) {
        const chunks = Object.values(bundle)
        const entry = chunks.find(x => x.isEntry)
        const css = chunks.filter(x => x.fileName.endsWith('.css')).map(x => x.source).join('\n')
        if (!entry || !css || chunks.some(x => x !== entry && !x.fileName.endsWith('.css')))
          throw new Error('Unexpected plugin asset layout')
        const code = entry.code.replace(/(["'])(mdi-[a-z0-9-]+)\1/g, (token, _, name) => {
          const key = name.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase())
          if (!icons[key]) throw Error('Missing SVG for ' + name)
          return JSON.stringify('svg:' + icons[key])
        }).replace(/import\s*\{([^}]+)\}\s*from\s*["']vue["'];?/g,
          (_, names) => {
            const missing = names.split(',').map(n => n.trim().split(/\s+/)[0]).filter(n => !runtime.includes(n))
            if (missing.length) throw Error('Unsupported CC Vue exports: ' + missing.join(', '))
            return 'const {' + names.replace(/\s+as\s+/g, ':') + '} = globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__;'
          })
        if (/^import\s/m.test(code) || !code.includes('__CC_CSS__')) throw new Error('Unresolved module or style')
        writeFileSync('../../plugins/subtitlemanualupload/frontend.js',
          '// Generated from tools/subtitlemanualupload. See README.md for attribution.\n' +
          code.replace(/["']__CC_CSS__["']/, () => JSON.stringify(css)))
      },
    },
  ],
  build: {
    write: false, minify: false, cssMinify: true,
    lib: { entry: 'index.js', formats: ['es'], fileName: 'frontend' },
    rollupOptions: { external: ['vue'] },
  },
})
