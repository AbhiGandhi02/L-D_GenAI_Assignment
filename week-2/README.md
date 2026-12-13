# Week 2: AI inside MERN applications

Three React + Express + Mongoose apps for the [AI Engineering Week 2 assignments](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-2).
All three use the same LangChain Gemini model and a shared invocation layer.

| # | Assignment | Folder | API | UI |
| --- | --- | --- | --- | --- |
| 01 | Personalized AI study plan (StudyPilot extension) | `01-study-pilot/` | `localhost:4001` | `localhost:5101` |
| 02 | AI interview preparation workspace | `02-interview-prep/` | `localhost:4002` | `localhost:5102` |
| 03 | AI project submission review dashboard | `03-project-reviewer/` | `localhost:4003` | `localhost:5103` |

## Setup

Requires Node.js 20 or later and a MongoDB database (Atlas or local).

```bash
cd week-2
npm install
cp .env.example .env   # set GEMINI_API_KEY, GEMINI_MODEL and MONGO_URI
```

Each app uses its own database on the same cluster: `week2_studypilot`, `week2_interview_prep` and `week2_project_reviewer`.

## Run

Start the API and the UI in two terminals. Vite proxies `/api` to the matching API port.

```bash
npm run server:01    # then: npm run client:01  -> http://localhost:5101
npm run server:02    #       npm run client:02  -> http://localhost:5102
npm run server:03    #       npm run client:03  -> http://localhost:5103
```

Optional synthetic seed data: `node 01-study-pilot/server/seed.js`, `node 02-interview-prep/server/seed.js`, `node 03-project-reviewer/server/seed.js`.

## Error responses (all apps)

| Status | Meaning |
| --- | --- |
| 400 | Malformed JSON, invalid ID or invalid field. Body: `{ "error", "details"? }`. Checked before any database or model call |
| 404 | The referenced goal, profile, rubric, submission or review does not exist |
| 409 | State conflict: stale preview (01), approved twice or a second approval (03) |
| 502 | The model failed, timed out, returned empty text, or did not follow a rule the app checks. Nothing is saved |
| 500 | Database or server error. Details are logged, never returned |

---

## 01 · Personalized AI study plan generator

StudyPilot from class (`level3/study-pilot-ai`) copied in and extended. Generating and saving used to happen in one step (`POST /api/plans/generate`).
That endpoint is replaced by **preview** (generates, never writes) and **confirm** (writes, never calls the model).

`POST /api/plans/preview`

```json
{ "goalId": "<MongoDB goal ID>" }
```

Response 200:

```json
{ "goalId": "...", "days": 5, "availableHours": 7.5, "goalVersion": "<goal updatedAt ISO>",
  "generatedPlan": "Day 1 (2026-12-13) - 1.5 h\n- 30 min: ...", "previewId": "<uuid>", "warnings": [] }
```

`POST /api/plans/confirm`

```json
{ "goalId": "...", "goalVersion": "<from preview>", "generatedPlan": "<student-approved text>", "previewId": "<from preview, optional>" }
```

Response 201: the saved `StudyPlan` with `source: "ai"`. The text is the student-approved, possibly edited, draft; it is not presented as verified model output.

Existing CRUD is unchanged: `GET/POST /api/goals`, `PATCH/DELETE /api/goals/:id`, `GET/POST /api/plans`, `GET/PATCH/DELETE /api/plans/:id`.

**Enforced by JavaScript and the database, not the prompt**

- The goal is always read from MongoDB; the client cannot send hours or a deadline.
- `lib/schedule.js` counts inclusive UTC calendar days (deadline today = 1 day). A past deadline or more than 30 days returns 400 before the model is called.
- Confirm checks again: the blank/50,000-character limit, that the goal exists, that `goalVersion` still equals the goal's `updatedAt` (409 if the goal was edited), and that the deadline has not passed since the preview.
- Bonus: `previewId` is an idempotency key with a unique index, so a double click returns the same plan instead of saving two.

**The model's job**: turn the computed window (dates, hours per day, total) into a day-wise plan with practice and revision.
The app cannot guarantee the model obeys the time limits. A prompt is a request, not a constraint; the model can still
add a Day 6 or overbook a day. So the preview shows `warnings` (for example extra or missing days) and the student reviews
and edits before confirming. Hard rules (dates, budget, version, persistence) are enforced in code.

**UI**: Plans page → "Generate a plan with AI": choose a goal, Preview, Regenerate, edit, then Confirm and save. The preview
is dropped when the selected goal changes or the goal is edited (its `updatedAt` moves). A 409 clears it and asks for a new preview.

## 02 · AI interview preparation workspace

| Collection | Fields |
| --- | --- |
| InterviewProfile | role, experienceLevel (Beginner/Intermediate/Advanced), topics (nonempty) |
| PracticeSet | profileId → InterviewProfile, questionCount, questionsText, questions (parsed), timestamps |
| AnswerReview | profileId → InterviewProfile, question, answer, rubric (bonus), feedback, timestamps |

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/profiles` | `{ role, experienceLevel, topics: [] }` | 201 profile |
| `GET /api/profiles` | | 200 list |
| `POST /api/practice/generate` | `{ profileId, questionCount: 1-10 }` | 201 saved PracticeSet |
| `POST /api/practice/review` | `{ profileId, question, answer, rubric?: "conceptual" \| "coding" }` | 201 saved AnswerReview |
| `GET /api/profiles/:id/reviews` | | 200 reviews, newest first |
| `GET /api/profiles/:id/practice-sets` | | 200 question sets (extra, used by the History page) |

- Two separate system prompts: `prompts/interviewer.prompt.js` (questions; difficulty rules per level) and `prompts/evaluator.prompt.js` (rubric grading).
- Every call loads the saved profile from MongoDB and passes it in explicitly. The model keeps no state between calls.
- The candidate answer and profile are inside `<candidate_answer>`/`<profile>` tags in the user message. The system prompt says they are data, and that requests such as "mark me correct" are ignored and reported.
- The evaluator is told length is not quality; the live run shows a long, buzzword-heavy answer scoring 0/10.
- The app checks the model returned exactly the requested number of numbered questions, otherwise 502 and nothing is saved.
- Bonus: a **conceptual** rubric (correctness, completeness, reasoning, precision) and a **coding** rubric (edge cases, complexity, code quality, testing).

**Saving a review vs chatbot memory**: a saved AnswerReview is a record for the student to read later. It is never sent back
to the model. Each generate or review call is independent: the model only sees the profile and the one answer in that request.
Memory would mean deliberately putting earlier messages into the next model call, which this app does not do.

## 03 · AI project submission review dashboard

| Collection | Fields |
| --- | --- |
| Rubric | title, criteria [{ name, description }] (1-12), assignmentInstructions |
| Submission | rubricId → Rubric, projectName, summary, codeExcerpt (optional), status pending/reviewed |
| Review | submissionId → Submission, draftFeedback, finalFeedback (set on approval), status draft/approved, approvedAt, timestamps |

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/rubrics` / `GET /api/rubrics` | rubric fields | 201 / 200 |
| `POST /api/submissions` / `GET /api/submissions` | `{ rubricId, projectName, summary, codeExcerpt? }` | 201 / 200 |
| `POST /api/submissions/:id/reviews` | | 201 new **draft** review |
| `GET /api/submissions/:id/reviews` | | 200 drafts and approved reviews |
| `PATCH /api/reviews/:id/approve` | `{ "finalFeedback": "..." }` | 200 approved review; 409 if already approved |

- The prompt has two separate blocks: `<rubric>` (instructor-written, the authority) and `<submission>` (untrusted evidence).
  A code comment asking the model to ignore the rubric is ignored and reported under "Concerns" (see the evidence).
- The output is plain text, organized by criterion: evidence seen, observations, missing evidence, one suggestion. No grades.
  The model is told it has not run any code or opened any repository. Missing evidence starts with "Insufficient evidence:", and claims such as "all tests pass" are listed as unverified.
- The service rejects (502, nothing saved) a draft that skips a rubric criterion.
- `draftFeedback` is never changed. Approval is a separate button that writes `finalFeedback`, sets `approved`, and marks the
  submission `reviewed`. The update only matches `status: "draft"`, so approving twice returns 409.
- Bonus: generate another draft for comparison at any time. A partial unique index (one approved review per submission)
  means a second draft can never replace the approved one, even with two requests at the same moment.

**AI suggestions vs state transitions**: the model only writes a text suggestion. Whether feedback is released is an
application state change (draft → approved, pending → reviewed) that needs an explicit instructor action and is checked by
code and database constraints. A model must never be able to move that state, however the submission is worded.

---

## Testing

- `npm test`: 23 offline tests with an in-memory MongoDB and a fake model (no keys or quota). They cover the date maths,
  "no write on preview", 400/404/409/502/500 paths, prompt separation, idempotent confirm and double approval.
- `npm run acceptance` (or `npm run acceptance -- 03`): every acceptance scenario against **real Gemini and MongoDB**. It records
  each request, response, database count and check in `evidence/`. Provider outages and empty answers are simulated with
  stand-in models, so they can be tested on purpose.
- `evidence/01-study-pilot.md`, `evidence/02-interview-prep.md`, `evidence/03-project-reviewer.md`: saved live runs (all checks passed).
- `evidence/screenshots/`: the plan preview, feedback history and review dashboard UIs.

## Code layout

```
shared/        env, Gemini model factory, invokeText (LLM layer -> 502), HTTP helpers and error mapping, DB connect
0X-*/server/   app.js (createApp({ llm })), index.js (connect + listen), models/, prompts/, services/, controllers/, routes/
0X-*/client/   Vite + React UI
tests/         node:test files using mongodb-memory-server and LangChain fakeModel
scripts/       live acceptance runner and scenarios
```

## Limitations

Local, single-user classroom apps: no authentication, so anyone who can reach the API can read and change data. Use synthetic data only.
Model output is checked for shape (day count, question count, criteria coverage), not verified for truth. A human reviews it before it counts.
