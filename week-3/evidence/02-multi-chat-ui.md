# Acceptance run: 02-multi-chat-ui

2026-12-13 | model: gemini-3.5-flash-lite | backend: `npm run server:01` (Map memory, port 4101) | UI: `npm run client:02` (port 5201)

Driven in headless Chromium with Playwright. A small wrapper around `window.fetch` recorded every request body
the page sent (the same data the browser Network tab shows), and the backend terminal printed each model input.
Pending, disabled and error states were read from the DOM.

| # | Scenario | Expected | Observed | Result |
| --- | --- | --- | --- | --- |
| 1 | New chat A, send two messages | Same UUID in both requests | Both POSTs sent `4c911911-81e6-4be9-908a-4536c7735f95` | PASS |
| 2 | New chat B | New ID, blank transcript | `62b4680c-4ae5-48a6-ab08-fb41f5ced083`, 0 messages | PASS |
| 3 | In B, ask something only said in A | No A history supplied | Model input for B = system + current prompt; reply: "You haven't mentioned your preferred language to me yet..." | PASS |
| 4 | Switch back to A | A transcript restored; follow-ups use A's ID | 4 messages restored; next POST used `4c911911-…`; reply: "You said your preferred programming language is JavaScript." | PASS |
| 5 | Try to switch during loading | Blocked | While A's request was pending: New Chat disabled, Send disabled, other chats disabled, "Tutor is thinking…" shown | PASS |
| 6 | Backend returns 502 (server restarted with an invalid Gemini key) | Error visible, no fabricated reply | POST returned 502; assistant bubbles stayed at 3; alert "The AI service failed. Please try again."; the user message marked "Not answered" and the text returned to the input box for retry | PASS |
| 7 | Refresh page | Local chat list disappears | 2 chats before refresh, 1 new empty chat (new UUID `ace8a1a5-…`) after; nothing is persisted | PASS |

Also covered by `npm test` (`tests/02-chat-state.test.js`): a reply that arrives after the user switched chats is
added to the chat that sent it, a failed request never becomes an assistant message, and state updates are immutable.

## Requests recorded in the browser

```json
[
  { "method": "POST", "status": 200, "body": { "conversationId": "4c911911-81e6-4be9-908a-4536c7735f95", "prompt": "My preferred language is JavaScript. Explain closures with a tiny example." } },
  { "method": "POST", "status": 200, "body": { "conversationId": "4c911911-81e6-4be9-908a-4536c7735f95", "prompt": "Simplify the previous example even more." } },
  { "method": "POST", "status": 200, "body": { "conversationId": "62b4680c-4ae5-48a6-ab08-fb41f5ced083", "prompt": "Which programming language did I say I prefer, and what example did you just show me?" } },
  { "method": "POST", "status": 200, "body": { "conversationId": "4c911911-81e6-4be9-908a-4536c7735f95", "prompt": "Which programming language did I say I prefer? One sentence." } },
  { "method": "POST", "status": 502, "body": { "conversationId": "4c911911-81e6-4be9-908a-4536c7735f95", "prompt": "Give me one closure exercise." } }
]
```

## Backend terminal: what the LLM actually received

````text
[model input] mode=map id=4c911911-81e6-4be9-908a-4536c7735f95 | system(tutor rules) -> user("My preferred language is JavaScript. Explain ...")
[model input] mode=map id=4c911911-81e6-4be9-908a-4536c7735f95 | system(tutor rules) -> user("My preferred language is JavaScript. Explain ...") -> assistant("A **closure** is a function that remembers an...") -> user("Simplify the previous example even more.")
[model input] mode=map id=62b4680c-4ae5-48a6-ab08-fb41f5ced083 | system(tutor rules) -> user("Which programming language did I say I prefer...")
[model input] mode=map id=4c911911-81e6-4be9-908a-4536c7735f95 | system(tutor rules) -> user("My preferred language is JavaScript. Explain ...") -> assistant("A **closure** is a function that remembers an...") -> user("Simplify the previous example even more.") -> assistant("Here is an even simpler example:\n\n```javascri...") -> user("Which programming language did I say I prefer...")
````

## UI state, server RAM and the LLM input

- **UI state** (React `useState`): the chat list, titles and transcripts shown on screen. It exists only in this tab and is lost on refresh.
- **Server RAM** (the Map in `01-memory-tutor/memory/map.js`): role/content pairs per conversation ID. It survives a page refresh (re-using the same ID would still recall), but not a server restart.
- **LLM input**: built again for every request from the system prompt, the Map entry for the ID that was sent, and the new prompt. The visible transcript is never sent; only the ID is, so the server's copy is what the model sees.

## Screenshots

- `screenshots/w3-02-chat-A-two-messages.png`: chat A after two turns
- `screenshots/w3-02-chat-B-isolated.png`: chat B with a new ID, no knowledge of A
- `screenshots/w3-02-back-to-A-restored.png`: switching back restores A; the follow-up recalls JavaScript
- `screenshots/w3-02-backend-502.png`: 502 shown as an error, no assistant reply invented
- `screenshots/w3-02-after-refresh.png`: after a refresh only one new empty chat remains
