import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    },
    // onnxruntime-web, which three workers bundle (the references', the embedding's and the
    // speech's; each `?modulePath` entry is a build of its own), and Hugging Face's tokenizers,
    // which the last two do, as chunks of their own: each build emits the same bytes under the same
    // hashed name, which electron-vite writes once, so the workers share one copy. A worker that
    // came to import either differently would make its chunk differ, under a hash of its own: the
    // copy duplicated again, nothing broken. An import with a query (?asset) is neither's module.
    // Every process's bundle ships minified, esbuild's way (docs/releases.md R8), where
    // electron-vite's default minifies nothing: the app's own names mangled and its comments gone
    // from what the package carries. A dev build is untouched; the strings stay as they are.
    build: {
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('?')) return undefined
            if (/node_modules\/onnxruntime-(web|common)\//.test(id)) return 'ort'
            if (/node_modules\/@huggingface\/tokenizers\//.test(id)) return 'tokenizers'
            return undefined
          }
        }
      }
    }
  },
  preload: {
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    },
    build: { minify: 'esbuild' }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared'),
        // The proofreader's dictionaries and Harper's slim binary, emitted as the worker's assets
        // (docs/proofreader.md §3.3): their packages export no files, so each directory is
        // reached by an alias.
        '@dictionary-en': resolve('node_modules/dictionary-en'),
        '@dictionary-en-gb': resolve('node_modules/dictionary-en-gb'),
        '@dictionary-en-ca': resolve('node_modules/dictionary-en-ca'),
        '@dictionary-en-au': resolve('node_modules/dictionary-en-au'),
        '@harper-wasm': resolve('node_modules/harper.js/dist')
      }
    },
    // The proofreader's worker is an ES module (src/renderer/src/proof/worker.ts), which imports
    // the tagger's chunk (./wink.ts) at its first need. Its CommonJS and ESM dependencies are
    // pre-bundled when the dev server starts: found only when the worker first imports them, they
    // would reload the window.
    worker: { format: 'es' },
    build: { minify: 'esbuild' },
    optimizeDeps: {
      include: [
        'nspell',
        'mnemonist',
        'double-metaphone',
        'harper.js',
        'wink-nlp',
        'wink-eng-lite-web-model',
        'syllable'
      ]
    },
    plugins: [react()]
  }
})
