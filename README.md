# Draftwright

Draftwright is a desktop app for writing novels with AI assistance. It runs on macOS and Windows.
Books are stored as files on your computer. You connect it to the model provider of your choice
(Anthropic, Google, OpenAI or xAI) using your own API key, or to a local model served by LM Studio
or Ollama.

The app is built around a simple idea: the model should have the same information about your book
that you do. You maintain the characters, places and events in a Story Bible, the structure in an
Outline, and your style in a set of samples. When you ask for a draft, a rewrite or a check,
Draftwright selects the parts of that material that are relevant to the current scene, sends only
those to the model, and applies your style rules to the result.

## Tech stack

- Electron app written in TypeScript, with a React front end, built with electron-vite.
- Each book is a single SQLite database file. The app's settings are a second SQLite file.
- API keys are stored in the operating system keychain.
- Anthropic is accessed through the Messages API, OpenAI and xAI through the Responses API, and
  Google through the Gemini API, each via the vendor's official SDK. Local servers are accessed
  through the OpenAI-compatible chat API, which covers LM Studio, Ollama, llama.cpp and vLLM.
- Proofreading, semantic search, transcription and OCR all run locally on your machine.

## Features

### Write

The editor is built on TipTap. Each scene shows its beats next to the prose, tracks its word count
against the target set in the outline, and autosaves. Side panels show the context that will be
sent to the model, a chat about the scene, attached references, the generator and the proofreader.
You can select a passage and have it rewritten, continued, expanded or shortened in your style.

Manuscripts can be imported from Markdown and exported to Markdown, plain text, HTML, DOCX, EPUB
or PDF.

### Outline

The outline is a tree of acts, chapters, scenes and beats, reordered by drag and drop. Each node
has a summary, a purpose, a word target, a point of view and a draft status. Setups can be linked
to their payoffs, and any node can be linked to the Story Bible entries and events it involves.

### Story Bible

The Story Bible stores characters, places, factions, items and any custom entry types you define,
with user-defined fields. Events can be linked to any entry. Timelines come in three types:
ordered, relative and dated.

### Style

A style anchor (a sample of your own prose), a voice definition for each character, and a banlist
of phrases the model must not use. The anchor and voices are included in every generation request.
The banlist is enforced by the model and checked again by the proofreader.

### Context assembly

Before each request, Draftwright builds a graph of the book and selects what the current scene
needs: linked entries, preceding events, chapter synopses, the scene's beats, and related passages
found by semantic search. Semantic search uses embeddings computed locally with EmbeddingGemma 2
running on ONNX Runtime, which supports text, images and audio. Voyage AI can be used instead if
you prefer a hosted embedding service. Token counts are measured with the GPT tokenizer so that
context budgets are accurate.

### Generate

Scene generation runs in multiple passes: a draft from the beats, a consistency check against the
bible and the outline, and a revision in your style. Each pass can be routed to a different
provider, model tier and effort level, with a fallback. Every pass's output is stored, and nothing
is written into the scene until you apply it.

Draftwright reads each provider's model list directly, including the effort levels each model
supports and its retirement date where the provider publishes one. Settings warns you when a model
you are using is being retired or is no longer listed, and suggests a replacement.

### Proofread

The proofreader runs entirely on your machine. Spelling uses Hunspell dictionaries for British,
American, Canadian and Australian English. Grammar is checked by Harper (compiled to WebAssembly).
A part-of-speech tagger detects point-of-view slips and constructions your style rules prohibit.
A phonetic comparison flags character names that sound too similar. Additional rules cover banned
phrases, dialogue tags and pacing statistics. A cleanup pass normalizes quotation marks, dashes and
spacing.

Optionally, a model can review the scene as well. Its findings are presented individually for you
to accept or reject.

### References

The References library holds research material attached to Story Bible entries and scenes.
Supported formats are PDF, DOCX, EPUB, HTML, ODT, RTF and plain text, plus images including HEIC
and TIFF. Scanned pages are processed with OCR using the PP-OCRv5 models. Audio recordings are
transcribed locally with Whisper. Videos are analyzed by both audio and picture: frames are
captured at scene changes, and you can mark additional moments. All of this is readable by the
model and searchable by meaning.

### Chat

A chat interface for discussing the book with the model. Conversations can branch at any point.
The model can look up information in the bible, outline and prose, and, if you enable it, make
edits that can be reverted in a single step. Anthropic's prompt caching is used to avoid resending
unchanged context. Model reasoning is stored alongside each reply.

### Versions

Every change to the book's database is recorded through database triggers. You can view any
earlier state of a scene, entry or outline, compare it with the current version, and revert.

### Home

Home lists your books and provides manuscript import. The Help button starts a guided tour using a
complete sample book, *The Monkey's Paw* by W. W. Jacobs.

## Installation

Download the latest version from the [Releases](../../releases) page. Builds are available for
macOS (Apple silicon and Intel) and Windows.

The installers are not code-signed yet, so the operating system will show a warning on first
launch. On macOS, right-click the app and choose Open, or allow it under System Settings → Privacy
& Security. On Windows, click "More info" and then "Run anyway".

After installing, open Settings and add an API key for your provider, or point the local endpoint
at LM Studio or Ollama. The Help button on the Home screen is a good place to start.

## Data storage

All data is kept in a local folder: `~/Library/Application Support/ai-writer/` on macOS and
`%APPDATA%\ai-writer\` on Windows. It contains one file for the app and one file per book. To back
up, copy the folder.

Text is sent only to the model provider you configure, and only the portion required for the
current task. The models used for search, transcription and OCR run locally. The search and
transcription models are downloaded once from Hugging Face on first use.

## License

Draftwright is closed source. It is free to download and use under the terms in
[LICENSE.md](LICENSE.md).

This repository holds two files from the app for reference: its build configuration,
[electron.vite.config.ts](electron.vite.config.ts), and its release check,
[scripts/release-check.mjs](scripts/release-check.mjs). The rest of the source is private.

## Feedback

Please open an issue on this repository for bugs or feature requests.
