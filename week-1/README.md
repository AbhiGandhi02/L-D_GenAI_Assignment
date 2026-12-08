# Week 1: Gemini SDK, LangChain, tools and agents

Six Express backends for the [AI Engineering Week 1 assignments](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-1).

## Setup

Requires Node.js 20 or later.

```bash
cd week-1
npm install
cp .env.example .env   # then add your keys
```

`GEMINI_API_KEY` and `GEMINI_MODEL` are always required. `TAVILY_API_KEY` is needed for 03 and 06.

## Run

| # | Assignment | Command | Endpoint |
| --- | --- | --- | --- |
| 01 | Customer support (Gemini SDK) | `npm run start:01` | `POST localhost:3001/support/reply` |
| 02 | Interview evaluator (LangChain) | `npm run start:02` | `POST localhost:3002/interview/evaluate` |
| 03 | Career research (Tavily agent) | `npm run start:03` | `POST localhost:3003/career/analyze` |
| 04 | University helpdesk (custom tool) | `npm run start:04` | `POST localhost:3004/helpdesk/chat` |
| 05 | Expense assistant (several tools) | `npm run start:05` | `POST localhost:3005/expenses/chat` |
| 06 | Shopping advisor (store tools + Tavily) | `npm run start:06` | `POST localhost:3006/shopping/chat` |

Set `PORT` to override a port.

## Request bodies

All fields are required non-blank strings unless noted.

| # | Fields |
| --- | --- |
| 01 | `customerName`, `complaint`, `tone` (`professional`, `friendly` or `apologetic`) |
| 02 | `topic`, `difficulty`, `question`, `candidateAnswer`; optional `referenceAnswer` (bonus) |
| 03 | `targetRole`, `currentSkills` (string array, may be empty), `experienceLevel`, `location`; optional `weeksAvailable` 1-26, default 4 (bonus) |
| 04 | `prompt` |
| 05 | `prompt`; optional `authorizedExpense` (bonus, below) |
| 06 | `prompt` |

```bash
curl -X POST localhost:3004/helpdesk/chat -H "Content-Type: application/json" \
  -d '{"prompt":"Is 70% attendance enough?"}'
```

| Status | Body |
| --- | --- |
| 200 | `{ "response": "..." }` |
| 400 | `{ "error", "details"? }`: invalid input; the model is not called |
| 502 | `{ "error" }`: the AI or search service failed, or returned an empty answer |

### Adding an expense (05 bonus)

The `add_expense` tool writes only if the same request authorizes that exact expense. Data resets on restart.

```json
{ "prompt": "Add INR 250 for food", "authorizedExpense": { "category": "food", "amount": 250 } }
```

## Testing

- `npm test`: offline tests using fake models; no keys needed.
- `npm run acceptance` (or `npm run acceptance -- 04 05`): runs every acceptance scenario against the real
  APIs and saves responses and tool logs in `evidence/`. This uses API quota.
- `evidence/`: saved live runs, with an image of each request, response and tool log in `evidence/screenshots/`.
- `postman_collection.json`: import into Postman to send the same requests by hand.

## Design notes

- **Layout:** each folder has `app.js` (endpoint and agent) and `server.js` (real clients, created once). Clients are
  passed in, so tests can replace them. Common code is in `shared/`.
- **Calculations are JavaScript:** expense totals, filters, stock and bundle prices never rely on model arithmetic.
- **Search is verified:** 03 returns 502 if the trace has no search results. 03 and 06 remove links search did not return.
- **Tool logs:** agents print `[tool call]` and `[tool result]` to the terminal; clients get only the final text.
- **Untrusted input:** user text is kept separate from system instructions, and prompts treat it as data.
