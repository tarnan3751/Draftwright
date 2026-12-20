# Engineering notes

The source for Draftwright is private. This page describes the three parts of the design that
took the most work.

## 1. Version history for tables created at run time

Draftwright records every change to a book so that it can be compared or reverted later. Doing
this in application code is fragile, because any feature that forgets to record a write leaves a
gap in the history. Draftwright does it in the database instead. Every table that belongs to a
book has SQLite triggers that copy each changed row into a journal as JSON, before and after the
change. Changes are grouped into versions, and the triggers reject any write made while no version
is open.

Custom Story Bible types make this harder. A type the user adds, such as "Spells" or "Ships", is
a real table created while the app is running. Its fields are real columns that the user can add,
rename or delete. The triggers for these tables are generated from the current columns and rebuilt
in the same transaction whenever a column changes. SQLite does not fire triggers when a column or
table is dropped, so the code that makes those changes writes the affected rows to the journal
itself.

A user can restore a whole version, which returns the book and its structure to that point. A
single version can also be undone. That reverses only the changes that version made, and only for
records that have not been edited since. Records that have been edited are reported as conflicts
and left alone unless the user chooses to overwrite them.

The data layer is tested inside Electron against a real database. A unit test also checks that
the trigger SQL written by an old migration still matches what the current code generates.

## 2. One code path for four model APIs

Draftwright supports four API formats:

- Anthropic's Messages API
- OpenAI's Responses API, which is also used for xAI
- Google's Gemini API
- The OpenAI-compatible chat completions API, used by local servers such as LM Studio and Ollama

All model calls go through a single function, so chat, scene generation and inline rewrites work
the same way with every provider. Each format has its own module, because the APIs disagree on
most details:

- Reasoning is requested and returned differently by each API. The app stores it in the provider's
  own format and sends it back on later turns where the API accepts that. Some providers require
  this when tools are in use.
- The output limit has a different parameter name in each API. The APIs also differ on whether
  reasoning counts toward the limit and on how they report a truncated reply.
- Tool calls and their results have a different shape in each format. Some servers do not assign
  call IDs, so the app generates them.
- Token usage is converted to a common format, with cached input counted separately, so that cost
  can be compared across providers.

Requests are built so that the part that does not change comes first and is identical between
calls, which provider prompt caches depend on. If a request is canceled, the text received so far
is returned as a normal result.

Local servers needed the most special handling. For example, some reject the `max_tokens`
parameter. The app retries once with the parameter the server asks for and remembers the answer
for that endpoint and model for a day.

Each format module has unit tests that replay scripted provider responses. The formats a local
server supports are also tested against a real local model.

## 3. Letting the model edit the book

In chat, the model has 13 tools.

| Purpose | Tools |
| --- | --- |
| Look something up | A scene, a Story Bible entry, a timeline, a search of the book, a reference, the proofreader's findings |
| Get an overview | The whole book, a scene and the scenes around it, opening a record on the user's screen |
| Write | Prose into a scene |
| General | `describe_routes`, `app_route`, `query_db` |

The three general tools let the model do what the interface can do without a separate tool for
every action. The interface talks to the main process through typed routes. A build script reads
the TypeScript declarations and comments for those routes and generates a catalog. The model reads
the catalog entries it needs and then calls a route by name. The arguments are validated against
the catalog before the call runs, and an error message lists the allowed values. A test fails if
any route the model can reach is missing a description. `query_db` runs SQL on a separate
read-only connection.

The model's access is limited in several ways:

- A conversation starts in "Look up" mode, where the model can read the book but not change it.
  The user has to turn on "Change the book" for each conversation.
- Some actions are never available. These include creating or deleting books, changing settings,
  reading API keys, reading other conversations and fetching web addresses.
- Every change the model makes to the book's content goes into the version history, grouped by
  turn, so each reply has a "Revert this turn" link.
- The app limits how many rounds a reply can run without making progress. It also detects loops,
  such as repeating the same call or rewriting the same passage. The model gets a warning first
  and is stopped if it continues.

A test reads every route the model can reach from the catalog and calls it the way a model would.
