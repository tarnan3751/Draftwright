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
    // Three workers bundle onnxruntime-web (references, embeddings and speech), and the last two
    // also bundle Hugging Face's tokenizers. Each `?modulePath` entry is a separate build, so
    // without manual chunks each worker would carry its own copy. Putting these libraries in
    // named chunks makes every build emit the same file under the same hashed name. electron-vite
    // writes that file once and the workers share it. If a worker ever imports one of them
    // differently, its chunk gets a different hash and the copy is duplicated, but nothing
    // breaks. Imports with a query string, such as ?asset, are left alone.
    //
    // All three bundles are minified with esbuild. electron-vite does not minify by default, so
    // without this the packaged app would ship readable names and comments. Dev builds are not
    // minified, and string contents are never changed.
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
        // The proofreader's worker loads the spelling dictionaries and Harper's slim WebAssembly
        // binary as assets. Those packages do not export their files, so each directory needs
        // an alias.
        '@dictionary-en': resolve('node_modules/dictionary-en'),
        '@dictionary-en-gb': resolve('node_modules/dictionary-en-gb'),
        '@dictionary-en-ca': resolve('node_modules/dictionary-en-ca'),
        '@dictionary-en-au': resolve('node_modules/dictionary-en-au'),
        '@harper-wasm': resolve('node_modules/harper.js/dist')
      }
    },
    // The proofreader's worker is an ES module that loads the part-of-speech tagger on first use.
    // Its dependencies are listed in optimizeDeps so that Vite pre-bundles them when the dev
    // server starts. If Vite found them only when the worker first imported them, it would reload
    // the window.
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
