# Week 3: conversation memory

One coding-tutor mini-project for the [AI Engineering Week 3 assignments](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-3),
built in three milestones that can each be run and graded on their own.

| # | Milestone | Folder | Run |
| --- | --- | --- | --- |
| 01 | Memory-enabled tutor: stateless → array → Map | `01-memory-tutor/` | `npm run server:01` (port 4101) |
| 02 | Multi-conversation React chat UI (uses 01's Map backend) | `02-multi-chat-ui/` | `npm run server:01` + `npm run client:02` (http://localhost:5201) |
| 03 | Persistent MongoDB history + history API (+ bonus UI) | `03-persistent-memory/` | `npm run server:03` (port 4103) + `npm run client:03` (http://localhost:5203) |

## Setup

Node.js 20 or later.

```bash
cd week-3
npm install
cp .env.example .env   # GEMINI_API_KEY, GEMINI_MODEL; MONGO_URI is needed only for 03
```

03 uses the `week3_tutor` database (override with `MONGO_DB`).

## API contract

`POST /api/tutor/chat` (01 and 03, same contract)

```json
{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }
```

200 → `{ "conversationId": "chat-1", "response": "..." }`

- `conversationId`: 1-100 letters, digits, `-` or `_` (a UUID fits). `prompt`: non-blank, at most 4000 characters.
- 400 invalid input (the model is not called) · 502 provider failure or empty answer · 500 database error (03).

01 only: `DELETE /api/tutor/conversations/:id` → 204. Clears that one conversation; reusing the ID starts empty.

03 only (plain database reads, no model call):

- `GET /api/conversations` → `[{ "id", "title", "updatedAt" }]`, most recently updated first.
- `GET /api/conversations/:id/messages` → `{ "conversationId", "messages": [{ "role": "user", "content": "..." }, ...] }`
  in chronological order; 404 for an unknown conversation, 400 for an invalid ID.

## How the model input is built

The model is stateless: it only knows what is in the current request. Every turn the app sends, in order:

```
system prompt  ->  this conversation's earlier user/assistant messages (oldest first)  ->  current prompt (once)
```

`shared/llm.js#buildMessages` does this for every milestone. The current prompt is stored only **after** a successful,
non-empty answer, so it appears in the model input exactly once and a failed call leaves the history unchanged.
Each server prints a sanitized trace line per call (roles and a 45-character preview, no keys):

```
[model input] mode=map id=chat-B | system(tutor rules) -> user("My preferred language is Python. Please reme...") -> assistant("Got it! ...") -> user("Which programming language did I say I prefer...")
```

## 01 · Memory-enabled coding tutor

`MEMORY_MODE` selects the stage; all three use the same route and controller (`app.js`).

| Stage | File | Model sees | Result |
| --- | --- | --- | --- |
| `stateless` | `memory/stateless.js` | system + current message | Cannot answer "which language do I prefer?" |
| `array` (exercise) | `memory/array.js` | one global array for every user | Chat B "remembers" chat A's preference. This is the shared-history bug |
| `map` (default) | `memory/map.js` | `Map<conversationId, messages[]>` | Each conversation is isolated |

The Map service handles unseen IDs as empty history (`has`/`get`), returns copies so callers cannot change stored
history, appends a user+assistant pair with `set`/`push`, and clears one ID with `delete`.

Why this is still limited:

- **An ID is not authentication.** Anyone who sends `chat-A` gets chat A's history. The ID only separates conversations.
- **RAM is lost on restart.** The Map lives in the Node process; the acceptance run restarts a real server process and shows the history is gone.
- **Unbounded growth.** Every turn adds two messages and every request sends the whole history, so memory use, token cost and
  latency keep growing until the context window is exceeded. Trimming or summarizing is for a later class.
- **Concurrency.** Two simultaneous requests on one ID both read the same history; their turns are appended in completion order.

## 02 · Multi-conversation chat UI

- The first chat's ID comes from `crypto.randomUUID()` in a lazy `useState` initializer. "+ New Chat" creates another. IDs are never made per request.
- State: `activeId` plus a keyed collection of `{ id, title, messages, error }`. The visible transcript is derived from `activeId`.
  The title is the first message (shortened), not LLM-generated.
- The pure helpers in `src/chatState.js` handle the state immutably and are unit-tested.
- The originating ID is captured before `await`, and the reply is added to that chat. While a request is pending, Send,
  New Chat and switching are disabled, so both protections are in place.
- A failed request shows the server's error, marks the message "Not answered" and puts the text back in the input box.
  It is never shown as an assistant reply.
- Bonus: "Delete chat" calls `DELETE /api/tutor/conversations/:id` with **that chat's ID** (clearing server RAM for it only),
  then removes it from the local list. Removing a chat only from the list would leave its history in server RAM until restart.
- No persistence: a refresh loses the list (the server Map still holds the history until restart).

**UI state vs server RAM vs LLM input**: the React state is what the user sees in this tab. The server Map is the
history the app keeps per ID. The LLM input is rebuilt for each request from the server Map entry for the ID that was sent.
The browser sends only `{ conversationId, prompt }`, never its transcript.

## 03 · Persistent conversation history (MongoDB)

| Collection | Fields | Notes |
| --- | --- | --- |
| Conversation | `_id` (string conversation ID), `title` (first prompt, 100 chars), `createdAt`, `updatedAt` | |
| Message | `_id` (ObjectId), `conversationId` (string), `role` user/assistant, `content`, timestamps | index `{ conversationId: 1, createdAt: 1, _id: 1 }` |

`conversationId` is a reference by convention only; MongoDB does not enforce it as a foreign key.

**Read path** (`services/history.service.js#getHistory`):

```js
Message.find({ conversationId }, { role: 1, content: 1 }).sort({ createdAt: 1, _id: 1 }).lean()
  -> map to { role, content } -> buildMessages(system, history, prompt)
```

Only the matching conversation is queried. `_id` breaks ties when two messages share a timestamp.

**Write path** (after a successful model answer, awaited before replying):

1. `Conversation.updateOne({ _id }, { $setOnInsert: { title } }, { upsert: true })`: creates the conversation on the first turn; the title is set only on insert, so it never changes; `updatedAt` moves every turn.
2. `Message.insertMany([user, assistant])` with user `_id` < assistant `_id`.

This is **not atomic**. If step 2 fails after step 1, a conversation may exist with no messages for that turn, and the
client gets 500 (no false success). A transaction would remove this gap but needs a replica set; it is out of scope here.

Errors are kept separate: a history read failure returns 500 without calling the model, a provider failure returns 502
with nothing written, and a write failure returns 500.

Bonus: `03-persistent-memory/client` loads `GET /api/conversations` on start and fetches a chat's messages when it is opened,
so chats reopen after a browser refresh or server restart.

Remaining limits: no authorization (anyone with an ID can read it through the GET routes); two concurrent turns on one ID
can interleave; history grows without limit and is all sent to the model.

## Testing

- `npm test`: 23 offline tests (fake model, in-memory MongoDB). They cover the Map service, the stateless/array/Map
  stages, isolation, clearing, validation, failures that leave history unchanged, chat-state routing, upsert/title/order,
  `_id` tie-breaking and database failures. The old Map tests stay in `01-memory.test.js`; MongoDB tests are in
  `03-persistent.test.js`.
- `npm run acceptance` (or `-- 01` / `-- 03`): live runs against Gemini (and Atlas for 03), including **real server process
  restarts**, saved to `evidence/`.

| Evidence | Shows |
| --- | --- |
| `evidence/01-memory-tutor.md` | Model input at each stage (stateless, array leak, Map), A/B isolation, simplify-previous, clear, 400s, 502 with unchanged history, restart forgets |
| `evidence/02-multi-chat-ui.md` + `screenshots/` | Browser run: same UUID per chat, new chat ID, isolation, restore on switch, blocked switching, 502 handling, refresh |
| `evidence/03-persistent-memory.md` | Document counts per turn, title kept, restart recalls from MongoDB, isolation, list/messages/404/400, 502 and 500, stored records and the index |
