# Engineering notes

Draftwright's source is private, so this page describes three parts of it that took the most
design work. Each section covers the problem, what the app does about it, and how that is tested.

## 1. Version history for tables created at run time

Every change to a book is recorded so that it can be compared and reverted later. Doing this in
application code means every feature has to remember to record its own writes, and one that
forgets leaves a hole in the history. Draftwright records changes in the database instead. Each
table that belongs to a book has SQLite triggers that copy the row, before and after, into a
journal as JSON. Changes are grouped into versions, and a trigger aborts any write to a book that
has no version open. The app cannot change a book without the change being recorded.

The Story Bible complicates this. A custom entry type, such as "Spells" or "Ships", is a real
table created while the app is running, and its fields are real columns that the user can add,
rename and delete. The triggers for these tables are generated from the table's current columns
and rebuilt in the same transaction whenever a column changes. SQLite fires no triggers when a
column or a table is dropped, so the functions that make those changes write the affected rows to
the journal themselves, in the same format the triggers use.

There are two ways to go back. Restoring a version returns the whole book, including its
structure, to how it stood at that point. Undoing a single version reverses only that version's
changes, and only where a record is still as that version left it. Anything edited since is
reported as a conflict and left alone unless the user chooses to overwrite it.

This is tested by a database probe that runs the real data layer inside Electron, and by unit
tests. One of them checks that the trigger text written by an old migration still matches what the
current code generates.

## 2. One code path for four model APIs

The app talks to models through four wire formats: Anthropic's Messages API, OpenAI's Responses
API (also used for xAI), Google's Gemini API, and the OpenAI-compatible chat completions API that
local servers such as LM Studio, Ollama, llama.cpp and vLLM provide. Every model call in the app
goes through one function, whether it comes from chat, scene generation or an inline rewrite. The
caller sends the same request and gets the same result whichever provider is behind it.

The formats differ in most details, so each has its own module. The main differences are:

- **Reasoning.** Each API asks for it and returns it differently. The app stores what came back
  in the provider's own form. Where the API accepts it, the app sends it back on later turns,
  which some providers require when tools are in use.
- **Length limits.** The parameter has a different name in each API. Whether reasoning counts
  toward the limit varies, and so does the signal that a reply was cut off.
- **Tool calls.** Each format has its own shape for a call and for its result. Some servers give
  calls no id, so the app assigns one.
- **Usage.** Token counts are converted to one shape with cached input counted separately, so cost
  and cache use can be compared across providers.

Requests are laid out so that the part that does not change between calls comes first and is
identical each time. That is what lets each provider's prompt cache work. Cancelling a request
returns the text received so far as a normal result, not as an error.

Local servers needed the most special cases. Some refuse the `max_tokens` parameter, for example.
The app retries once in the form the server asks for and remembers the answer for that endpoint
and model for a day.

This is tested by unit tests that replay scripted provider responses, and by a probe that runs
the formats a local server supports against a local model.

## 3. Letting the model edit the book

In chat, the model has thirteen tools. Six look things up: a scene, a Story Bible entry, a
timeline, a search of the book, a reference, and the proofreader's findings. Three give it a view:
an overview of the whole book, a scene with its neighbours in decreasing detail, and a way to open
a record on the user's screen. One writes prose into a scene. The last three are general purpose:
`describe_routes`, `app_route` and `query_db`.

Those three exist so that the model can do what the interface can do without a hand-written tool
for each action. The interface calls the main process over typed routes. A build script reads the
TypeScript declarations and comments of those routes and produces a catalogue. The model reads the
part of the catalogue it needs and then calls a route by name. The arguments are checked against
the catalogue before the call runs, and a refusal says which values are allowed. A test fails if a
route the model can reach has no description. `query_db` runs SQL on a separate read-only
connection.

Several things limit what the model can do:

- A conversation starts in "Look up" mode, where the model can read but not change the book. The
  user turns on "Change the book" for each conversation.
- Some things are out of reach in either mode: creating or deleting books, the settings, the API
  keys, other conversations, and fetching web addresses.
- Every change the model makes to the book's content goes into the version history described
  above, grouped by the turn that made it, so each reply has a "Revert this turn" link.
- The app counts rounds that make no progress and ends the reply when the allowance runs out. It
  also detects loops directly, such as the same call returning the same answer twice, or the same
  passage being rewritten over and over. The model is warned first and stopped if it continues.

This is tested by a probe that reads every reachable route from the catalogue and calls it the way
a model would.
