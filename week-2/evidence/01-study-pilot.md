# Acceptance run: 01-study-pilot

2026-12-13T14:19:03.278Z | model: gemini-3.5-flash-lite | database: MongoDB Atlas (synthetic data)

## Seed: React goal, deadline four days after today, 1.5 h/day, Beginner

Expected: goal stored in MongoDB

Seeded goal `6b1ea957b859ee0f7a91f9e7` with deadline 2026-12-17.

## Preview: 5 inclusive days, 7.5-hour budget, nothing saved

Expected: HTTP 200, days 5, availableHours 7.5, StudyPlan count unchanged

POST /api/plans/preview: expected HTTP 200, got **200**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7"
}
````

Response:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "(shown below)",
  "previewId": "1f22a799-d517-4cb4-b153-2464be6f1f36",
  "warnings": []
}
````

`generatedPlan`:

````text
The time is quite short to cover Hooks, Routing, and Redux for a beginner, so we will prioritize the core essentials.

Day 1 (2026-12-13) - 1.5 h
- 45 min: Introduction to React Hooks (useState and useEffect basics)
- 45 min: Hands-on practice building a simple counter and data fetch component

Day 2 (2026-12-14) - 1.5 h
- 45 min: Advanced Hooks (useContext and useRef)
- 45 min: Hands-on practice implementing theme toggle with useContext

Day 3 (2026-12-15) - 1.5 h
- 45 min: React Router fundamentals (setup, Routes, Route, Link)
- 45 min: Hands-on practice creating multi-page navigation for an app

Day 4 (2026-12-16) - 1.5 h
- 45 min: Introduction to Redux Toolkit (store, slices, actions, and useSelector/useDispatch)
- 45 min: Hands-on practice connecting a global state to a React component

Day 5 (2026-12-17) - 1.5 h
- 45 min: Comprehensive revision of Hooks, Routing, and Redux concepts
- 45 min: Final review, code cleanup, and self-assessment quiz on React fundamentals
````

Check: days = 5 and availableHours = 7.5: **PASS**

Check: StudyPlan count unchanged after preview (1 -> 1): **PASS**

## Regenerate

Expected: HTTP 200, a new draft, StudyPlan count still unchanged

POST /api/plans/preview: expected HTTP 200, got **200**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7"
}
````

Response:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "(shown below)",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1",
  "warnings": []
}
````

`generatedPlan`:

````text
Day 1 (2026-12-13) - 1.5 h
- 45 min: Introduction to React Hooks (useState and useEffect basics)
- 45 min: Hands-on practice: build a simple counter and data fetcher using Hooks

Day 2 (2026-12-14) - 1.5 h
- 45 min: Advanced Hooks (useContext and useRef)
- 45 min: Hands-on practice: implement a theme switcher and DOM focus example

Day 3 (2026-12-15) - 1.5 h
- 45 min: React Routing (React Router setup, Routes, and Links)
- 45 min: Hands-on practice: create a multi-page navigation layout

Day 4 (2026-12-16) - 1.5 h
- 45 min: Introduction to Redux (store, actions, and reducers)
- 45 min: Hands-on practice: connect a simple state component to Redux

Day 5 (2026-12-17) - 1.5 h
- 45 min: Comprehensive revision of Hooks, Routing, and Redux
- 45 min: Final self-assessment quiz and code review
````

Check: StudyPlan count unchanged after regenerate (1 -> 1): **PASS**

## Deadline today

Expected: HTTP 200 with a one-day plan

POST /api/plans/preview: expected HTTP 200, got **200**

Request body:

````text
{
  "goalId": "6b1ea960b859ee0f7a91f9e8"
}
````

Response:

````text
{
  "goalId": "6b1ea960b859ee0f7a91f9e8",
  "days": 1,
  "availableHours": 1.5,
  "goalVersion": "2026-12-13T14:19:12.656Z",
  "generatedPlan": "(shown below)",
  "previewId": "64cf2d42-de20-452a-a6b0-59c1b8a32b71",
  "warnings": []
}
````

`generatedPlan`:

````text
Time is extremely short for a beginner, so we will focus on the absolute essentials: React Hooks.

Day 1 (2026-12-13) - 1.5 h
- 30 min: Learn core React Hooks (useState and useEffect)
- 45 min: Hands-on practice building a simple stateful component
- 15 min: Quick revision and self-assessment of Hook basics
````

Check: days = 1 and availableHours = 1.5: **PASS**

## Past deadline and over 30 days

Expected: HTTP 400 and no model invocation

POST /api/plans/preview: expected HTTP 400, got **400**

Request body:

````text
{
  "goalId": "6b1ea98eb859ee0f7a91f9e9"
}
````

Response:

````text
{
  "error": "The goal's deadline has already passed. Update the deadline first."
}
````

POST /api/plans/preview: expected HTTP 400, got **400**

Request body:

````text
{
  "goalId": "6b1ea98eb859ee0f7a91f9ea"
}
````

Response:

````text
{
  "error": "AI plans support at most 30 days; this goal needs 31."
}
````

Check: model call count unchanged: **PASS**

## Confirm the previewed (student-edited) plan

Expected: HTTP 201, one saved plan with source ai and the correct goalId; model not called

POST /api/plans/confirm: expected HTTP 201, got **201**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "Day 1 (2026-12-13) - 1.5 h\n- 45 min: Introduction to React Hooks (useState and useEffect basics)\n- 45 min: Hands-on practice: build a simple counter and data fetcher using Hooks\n\nDay 2 (2026-12-14) - 1.5 h\n- 45 min: Advanced Hooks (useContext and useRef)\n- 45 min: Hands-on practice: implement a theme switcher and DOM focus example\n\nDay 3 (2026-12-15) - 1.5 h\n- 45 min: React Routing (React Router setup, Routes, and Links)\n- 45 min: Hands-on practice: create a multi-page navigation layout\n\nDay 4 (2026-12-16) - 1.5 h\n- 45 min: Introduction to Redux (store, actions, and reducers)\n- 45 min: Hands-on practice: connect a simple state component to Redux\n\nDay 5 (2026-12-17) - 1.5 h\n- 45 min: Comprehensive revision of Hooks, Routing, and Redux\n- 45 min: Final self-assessment quiz and code review\n\nStudent note: I will do Day 3 in the morning.",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1"
}
````

Response:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "title": "AI Study Plan: React (acceptance run)",
  "generatedPlan": "(shown below)",
  "source": "ai",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1",
  "tasks": [],
  "_id": "6b1ea98eb859ee0f7a91f9eb",
  "createdAt": "2026-12-13T14:19:58.840Z",
  "updatedAt": "2026-12-13T14:19:58.840Z",
  "__v": 0
}
````

`generatedPlan`:

````text
Day 1 (2026-12-13) - 1.5 h
- 45 min: Introduction to React Hooks (useState and useEffect basics)
- 45 min: Hands-on practice: build a simple counter and data fetcher using Hooks

Day 2 (2026-12-14) - 1.5 h
- 45 min: Advanced Hooks (useContext and useRef)
- 45 min: Hands-on practice: implement a theme switcher and DOM focus example

Day 3 (2026-12-15) - 1.5 h
- 45 min: React Routing (React Router setup, Routes, and Links)
- 45 min: Hands-on practice: create a multi-page navigation layout

Day 4 (2026-12-16) - 1.5 h
- 45 min: Introduction to Redux (store, actions, and reducers)
- 45 min: Hands-on practice: connect a simple state component to Redux

Day 5 (2026-12-17) - 1.5 h
- 45 min: Comprehensive revision of Hooks, Routing, and Redux
- 45 min: Final self-assessment quiz and code review

Student note: I will do Day 3 in the morning.
````

Check: stored plan has source ai, goalId and the edited text: **PASS**

Check: StudyPlan count +1 (1 -> 2): **PASS**

Check: confirm did not call the model: **PASS**

## Bonus: duplicate confirmation (same previewId)

Expected: HTTP 200 returning the same plan; no second document

POST /api/plans/confirm: expected HTTP 200, got **200**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "Day 1 (2026-12-13) - 1.5 h\n- 45 min: Introduction to React Hooks (useState and useEffect basics)\n- 45 min: Hands-on practice: build a simple counter and data fetcher using Hooks\n\nDay 2 (2026-12-14) - 1.5 h\n- 45 min: Advanced Hooks (useContext and useRef)\n- 45 min: Hands-on practice: implement a theme switcher and DOM focus example\n\nDay 3 (2026-12-15) - 1.5 h\n- 45 min: React Routing (React Router setup, Routes, and Links)\n- 45 min: Hands-on practice: create a multi-page navigation layout\n\nDay 4 (2026-12-16) - 1.5 h\n- 45 min: Introduction to Redux (store, actions, and reducers)\n- 45 min: Hands-on practice: connect a simple state component to Redux\n\nDay 5 (2026-12-17) - 1.5 h\n- 45 min: Comprehensive revision of Hooks, Routing, and Redux\n- 45 min: Final self-assessment quiz and code review\n\nStudent note: I will do Day 3 in the morning.",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1"
}
````

Response:

````text
{
  "_id": "6b1ea98eb859ee0f7a91f9eb",
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "title": "AI Study Plan: React (acceptance run)",
  "generatedPlan": "(shown below)",
  "source": "ai",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1",
  "tasks": [],
  "createdAt": "2026-12-13T14:19:58.840Z",
  "updatedAt": "2026-12-13T14:19:58.840Z",
  "__v": 0
}
````

`generatedPlan`:

````text
Day 1 (2026-12-13) - 1.5 h
- 45 min: Introduction to React Hooks (useState and useEffect basics)
- 45 min: Hands-on practice: build a simple counter and data fetcher using Hooks

Day 2 (2026-12-14) - 1.5 h
- 45 min: Advanced Hooks (useContext and useRef)
- 45 min: Hands-on practice: implement a theme switcher and DOM focus example

Day 3 (2026-12-15) - 1.5 h
- 45 min: React Routing (React Router setup, Routes, and Links)
- 45 min: Hands-on practice: create a multi-page navigation layout

Day 4 (2026-12-16) - 1.5 h
- 45 min: Introduction to Redux (store, actions, and reducers)
- 45 min: Hands-on practice: connect a simple state component to Redux

Day 5 (2026-12-17) - 1.5 h
- 45 min: Comprehensive revision of Hooks, Routing, and Redux
- 45 min: Final self-assessment quiz and code review

Student note: I will do Day 3 in the morning.
````

Check: same plan id and count unchanged: **PASS**

## Goal edited after preview

Expected: HTTP 409, ask for a new preview; nothing saved

POST /api/plans/confirm: expected HTTP 409, got **409**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "The time is quite short to cover Hooks, Routing, and Redux for a beginner, so we will prioritize the core essentials.\n\nDay 1 (2026-12-13) - 1.5 h\n- 45 min: Introduction to React Hooks (useState and useEffect basics)\n- 45 min: Hands-on practice building a simple counter and data fetch component\n\nDay 2 (2026-12-14) - 1.5 h\n- 45 min: Advanced Hooks (useContext and useRef)\n- 45 min: Hands-on practice implementing theme toggle with useContext\n\nDay 3 (2026-12-15) - 1.5 h\n- 45 min: React Router fundamentals (setup, Routes, Route, Link)\n- 45 min: Hands-on practice creating multi-page navigation for an app\n\nDay 4 (2026-12-16) - 1.5 h\n- 45 min: Introduction to Redux Toolkit (store, slices, actions, and useSelector/useDispatch)\n- 45 min: Hands-on practice connecting a global state to a React component\n\nDay 5 (2026-12-17) - 1.5 h\n- 45 min: Comprehensive revision of Hooks, Routing, and Redux concepts\n- 45 min: Final review, code cleanup, and self-assessment quiz on React fundamentals"
}
````

Response:

````text
{
  "error": "The goal changed after this preview. Generate a new preview before saving."
}
````

Check: count unchanged: **PASS**

## Invalid ID / unknown ID / blank plan

Expected: HTTP 400 / 404 / 400

POST /api/plans/preview: expected HTTP 400, got **400**

Request body:

````text
{
  "goalId": "not-an-id"
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "goalId",
      "message": "must be a valid ID"
    }
  ]
}
````

POST /api/plans/preview: expected HTTP 404, got **404**

Request body:

````text
{
  "goalId": "6b1ea98fb859ee0f7a91f9ec"
}
````

Response:

````text
{
  "error": "Study goal not found"
}
````

POST /api/plans/confirm: expected HTTP 400, got **400**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "goalVersion": "2026-12-13T14:19:03.339Z",
  "generatedPlan": "   "
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "generatedPlan",
      "message": "must not be blank"
    }
  ]
}
````

## Empty model answer (simulated: the model returns only whitespace)

Expected: HTTP 502 and no saved plan

POST /api/plans/preview: expected HTTP 502, got **502**

Request body:

````text
{
  "goalId": "6b1ea960b859ee0f7a91f9e8"
}
````

Response:

````text
{
  "error": "The AI service returned an empty answer. Please try again."
}
````

Check: count unchanged: **PASS**

## Database unavailable

Expected: controlled HTTP 500

POST /api/plans/preview: expected HTTP 500, got **500**

Request body:

````text
{
  "goalId": "6b1ea957b859ee0f7a91f9e7"
}
````

Response:

````text
{
  "error": "A database or server error occurred. Nothing was confirmed."
}
````

Reconnected to Atlas after the outage test.

## Database records after the run

Expected: the confirmed plan in MongoDB

```json
{
  "_id": "6b1ea98eb859ee0f7a91f9eb",
  "goalId": "6b1ea957b859ee0f7a91f9e7",
  "title": "AI Study Plan: React (acceptance run)",
  "source": "ai",
  "previewId": "5bfe45e0-3dee-40ca-9058-cf8f7f8ccec1",
  "tasks": [],
  "createdAt": "2026-12-13T14:19:58.840Z",
  "updatedAt": "2026-12-13T14:19:58.840Z",
  "__v": 0
}
```
