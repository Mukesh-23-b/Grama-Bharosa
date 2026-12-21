import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// Some parsers reject literal ASCII record separators from the socket dependency.
const portable = {
  name: 'escape-record-separator',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      for (const asset of Object.values(bundle))
        if (asset.fileName === 'index.html' && typeof asset.source === 'string')
          asset.source = asset.source.replaceAll('\x1e', '\\x1e')
    },
  },
}
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), portable],
  build: { target: 'es2020', chunkSizeWarningLimit: 5000 },
})
