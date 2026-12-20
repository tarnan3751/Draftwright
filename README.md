<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/logo-dark.svg">
    <img src="docs/media/logo-light.svg" alt="Draftwright" width="440">
  </picture>
</p>

<p align="center">
  A desktop app for writing novels. Your book is a file on your computer, and AI is optional.
</p>

<p align="center">
  <a href="../../releases/latest"><b>Download for macOS or Windows</b></a>
  &nbsp;·&nbsp;
  <a href="#walkthrough">Walkthrough video</a>
  &nbsp;·&nbsp;
  <a href="#how-its-built">How it's built</a>
</p>

![Typing a sentence in focus mode, then opening the Context and Generate panels](docs/media/hero.gif)

Draftwright is a writing app for macOS and Windows. Each book is a single file that holds the
manuscript, your notes and research, and the full history of changes.

To use the AI features, add your own API key for Anthropic, Google, OpenAI or xAI, or connect a
local model through LM Studio or Ollama. Everything else works without one.

When you use a model, Draftwright sends it the parts of your Story Bible, outline and style
samples that apply to the scene you are working on.

## Screenshots

| | |
| --- | --- |
| ![The Write screen](docs/media/screenshots/write.png) | ![Focus mode](docs/media/screenshots/focus-mode.png) |
| The Write screen, with your scenes on the left and the current scene's beats on the right. | Focus mode hides everything except the page. |
| ![The Context panel](docs/media/screenshots/context.png) | ![A timeline in the Story Bible](docs/media/screenshots/timeline.png) |
| The Context panel shows what would be sent to the model for this scene. | A timeline in the Story Bible. |
| ![The References library](docs/media/screenshots/references.png) | ![The Proofread report](docs/media/screenshots/proofread.png) |
| A video in the References library, with its caption and marked frames. | The proofreader's report for the whole book. |
| ![Chat with tool calls listed](docs/media/screenshots/chat.png) | ![Two versions compared](docs/media/screenshots/versions.png) |
| A chat reply, with the lookups and edits the model made listed under it. | Two versions of a scene compared. |

A [light theme](docs/media/screenshots/light.png) is also available.

The screenshots show the sample book that comes with the app, *The Monkey's Paw* by W. W. Jacobs.

## Walkthrough

[Download the walkthrough video](docs/media/walkthrough.mp4?raw=true) (about a minute and a half, 3.5 MB).

## With and without a model

| Works without a model | Needs a model |
| --- | --- |
| Writing, outlining and the Story Bible | Drafting a scene from its beats |
| Proofreading | Rewriting or continuing a passage |
| Version history | Chat about the book |
| Import and export | A second proofreading pass |
| References, with OCR and transcription | Image descriptions and document summaries |
| Semantic search | |

Search, OCR and transcription run on your computer.

## Features

### Write

The editor shows a scene's beats beside the prose and tracks the word count against the scene's
target. Focus mode hides everything except the page. You can select a passage and have a model
rewrite, continue, expand or shorten it.

You can import a manuscript from Markdown and export to Markdown, plain text, HTML, DOCX, EPUB or
PDF.

### Outline

The outline is a tree of acts, chapters, scenes and beats that you rearrange by dragging. Each part
can have a summary, a word target and a draft status, and setups can be linked to their payoffs.

### Story Bible

The Story Bible holds your characters, places, factions and items, plus any entry types you add.
Events can be linked to entries and placed on timelines.

### Style

You give Draftwright a sample of your own prose, a voice for each character and a list of banned
phrases. All three are sent with every generation request, and the proofreader checks the result
for banned phrases.

### Context

Before each request, Draftwright selects the material the current scene needs, such as linked
Story Bible entries and related passages found by semantic search. The Context panel shows what
will be sent and how many tokens it uses.

### Generate

Generation runs in several passes. A draft is written from the scene's beats, checked against the
Story Bible and outline, and then revised in your style. Each pass can use a different provider
and model. Nothing is written into the scene until you apply the result.

Draftwright reads each provider's current model list, and Settings warns you when a model you use
is being retired.

### Proofread

The proofreader checks spelling, grammar and your style rules, and flags character names that
sound too alike. It runs on your computer and supports British, American, Canadian and Australian
English.

A model can also review the scene. You accept or reject each of its suggestions.

### References

The References library stores your research and links it to Story Bible entries and scenes. It
reads documents (PDF, Word, EPUB and others), images, audio and video. Scanned pages go through
OCR and recordings are transcribed, so everything can be searched and read by the model.

### Chat

You can ask a model questions about your book, and it can look things up anywhere in it. If you
allow it, it can also make edits, and each reply's edits can be undone in one step. Conversations
can be branched at any message.

### Versions

Every change to a book is recorded. You can open an earlier version of anything in the book,
compare it with the current one and restore it.

## Installation

Download the latest version from the [Releases](../../releases/latest) page. There are builds for
macOS (Apple silicon and Intel) and Windows.

The installers are not code-signed yet, so your operating system will warn you the first time you
open the app.

- **macOS:** try to open the app once, then go to System Settings > Privacy & Security and click
  Open Anyway. On macOS 14 and earlier you can right-click the app and choose Open instead.
- **Windows:** click "More info", then "Run anyway".

You can start writing right away. To use a model, open Settings and add an API key, or point the
local endpoint at LM Studio or Ollama. The Help button on the Home screen opens a guided tour that
uses the sample book.

## How it's built

- Built with Electron, TypeScript and React, using electron-vite.
- Each book is a SQLite database file. App settings are stored in a second SQLite file.
- API keys are encrypted with the operating system keychain and read only by the main process.
- Anthropic, OpenAI, xAI and Google are called through their official SDKs. Local servers such as
  LM Studio, Ollama, llama.cpp and vLLM are called through the OpenAI-compatible chat API.
- Token counts use the GPT tokenizer. They are exact for OpenAI models and estimates for other
  providers.
- Prompt caching is on by default, which lowers the cost of sending the same context again.
- Other libraries: TipTap (editor), Hunspell dictionaries and Harper (spelling and grammar),
  PP-OCRv5 (OCR), Whisper (transcription) and EmbeddingGemma 2 on ONNX Runtime (semantic search).
  Voyage AI can be used for search instead.

```mermaid
flowchart TB
  subgraph renderer["Renderer process"]
    ui["React interface"]
    proof["Proofreader (web worker)"]
  end

  bridge["Preload bridge: 290 typed routes"]

  subgraph main["Main process"]
    handlers["Route handlers"]
    gen["Generation"]
    data["Data layer"]
  end

  workers["Utility processes:<br/>embeddings, file readers and OCR,<br/>speech to text"]
  providers["Anthropic, Google, OpenAI, xAI,<br/>or a local server"]
  appfile[("App file:<br/>settings, book list")]
  bookfile[("One file per book")]

  ui --- proof
  ui --> bridge --> handlers
  handlers --> gen --> providers
  handlers --> data
  data --> appfile
  data --> bookfile
  handlers --> workers
```

The interface has no direct access to the database or the API keys. It calls the main process
through a typed bridge, and only the main process reads book files or contacts a model provider.
Slower work runs outside the main process. The proofreader runs in a web worker, and embeddings,
file reading and transcription each run in a separate process.

| | |
| --- | --- |
| App code | 110,500 lines of TypeScript in 643 files |
| Unit tests | 3,704 tests in 303 files |
| Integration tests | 29 database test scripts and an end-to-end run of the built app |
| Routes between the interface and the main process | 290 |
| Database | 58 tables and 106 triggers in the sample book |
| Commits | 1,413 between May and November 2026 |

The tests and test harness together are larger than the app, at about 121,000 lines.

I designed Draftwright and built it with Claude Code over about six months. The design docs record
more than 400 decisions I made about how the app works, and Claude writes the code from them. Each
change is reviewed by a second agent and has to pass the tests before it is merged. I read the code
and test each release by hand.

Three parts of the app took the most design work. They are described in the
[engineering notes](docs/engineering.md):

1. [Version history for tables created at run time](docs/engineering.md#1-version-history-for-tables-created-at-run-time)
2. [One code path for four model APIs](docs/engineering.md#2-one-code-path-for-four-model-apis)
3. [Letting the model edit the book](docs/engineering.md#3-letting-the-model-edit-the-book)

## Data storage

All data is stored in one folder: `~/Library/Application Support/ai-writer/` on macOS and
`%APPDATA%\ai-writer\` on Windows. It holds one file for the app and one file per book. To back up
your work, copy the folder.

Your text is sent only to the model provider you set up, and only the parts needed for a request.
The search and transcription models are downloaded from Hugging Face the first time you use them.

## License

Draftwright is closed source. It is free to download and use under the terms in
[LICENSE.md](LICENSE.md).

Two files from the app are published here for reference: the build configuration,
[electron.vite.config.ts](electron.vite.config.ts), and the release check,
[scripts/release-check.mjs](scripts/release-check.mjs). The rest of the source is private.

## Feedback

To report a bug or request a feature, open an issue on this repository.
