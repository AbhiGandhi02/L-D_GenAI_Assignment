# Acceptance run: 03-persistent-memory

2026-12-13T14:23:29.865Z | model: gemini-3.5-flash-lite

## Fresh ID, successful first turn

Expected: one conversation document and two message documents

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": "I am a beginner and my preferred language is JavaScript. Explain closures with a small example."
}
````

Response:

````text
conversationId: 8b6a49ea-9285-48dd-a811-fccf09fde75a

A **closure** is a function that "remembers" the variables outside of it, even after the outer function has finished running. 

Think of it like a backpack the function carries around with it!

Here is a quick JavaScript example:

```javascript
function createGreeter(name) {
  // 'name' is in the outer function
  return function() {
    console.log("Hello, " + name + "!");
  };
}

const sayHelloToAlice = createGreeter("Alice");

// Even though createGreeter finished, the inner function 
// still remembers "Alice" inside its backpack.
sayHelloToAlice(); // Output: Hello, Alice!
```

Here, the inner function forms a closure over the variable `name`. 

Would you like to try modifying this example, or does this make sense?
````

MongoDB after turn 1 -> conversations with this ID: 1, messages: 2

Check: 1 conversation, 2 messages: **PASS**

## Second turn with the same ID

Expected: same metadata (title kept, updatedAt moves), four messages

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": "Simplify the previous example even more."
}
````

Response:

````text
conversationId: 8b6a49ea-9285-48dd-a811-fccf09fde75a

Here is an even simpler way to look at it. 

In this example, the inner function uses a variable `x` from the outer function:

```javascript
function outer() {
  let x = 10; // This goes into the inner function's backpack

  return function inner() {
    console.log(x);
  };
}

const myClosure = outer();
myClosure(); // Output: 10
```

Even though `outer()` is completely done running, `inner()` still remembers what `x` was. 

Does this simpler version help clear things up?
````

MongoDB after turn 2 -> conversations with this ID: 1, messages: 4

Check: 1 conversation, 4 messages: **PASS**

Check: title unchanged, createdAt unchanged, updatedAt later: **PASS**

Server terminal (model input):

````text
[model input] mode=mongodb id=8b6a49ea-9285-48dd-a811-fccf09fde75a | system(tutor rules) -> user("I am a beginner and my preferred language is ...") -> assistant("A **closure** is a function that \"remembers\" ...") -> user("Simplify the previous example even more.")
````

## Restart backend and reuse the ID

Expected: stored history (from MongoDB) informs the response

Server process stopped and started again.

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": "Which programming language did I say I prefer? One sentence."
}
````

Response:

````text
conversationId: 8b6a49ea-9285-48dd-a811-fccf09fde75a

You said your preferred language is JavaScript.
````

Server terminal after restart (model input):

````text
[model input] mode=mongodb id=8b6a49ea-9285-48dd-a811-fccf09fde75a | system(tutor rules) -> user("I am a beginner and my preferred language is ...") -> assistant("A **closure** is a function that \"remembers\" ...") -> user("Simplify the previous example even more.") -> assistant("Here is an even simpler way to look at it. \n\n...") -> user("Which programming language did I say I prefer...")
````

Check: answer mentions JavaScript: **PASS**

Check: model input had 4 stored messages before the new prompt: **PASS**

## Send a different ID

Expected: no messages from the first conversation in context

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "3ed2f867-6e88-44f2-a99b-df80d47c01a2",
  "prompt": "Which programming language did I say I prefer? One sentence."
}
````

Response:

````text
conversationId: 3ed2f867-6e88-44f2-a99b-df80d47c01a2

You have not mentioned your preferred programming language yet in our conversation!
````

Server terminal (model input):

````text
[model input] mode=mongodb id=3ed2f867-6e88-44f2-a99b-df80d47c01a2 | system(tutor rules) -> user("Which programming language did I say I prefer...")
````

Check: model input is system + current prompt only: **PASS**

Check: answer does not claim JavaScript: **PASS**

## List conversations

Expected: correct titles, latest activity first; only id/title/updatedAt

GET /api/conversations: expected HTTP 200, got **200**

Response:

````text
[
  {
    "id": "3ed2f867-6e88-44f2-a99b-df80d47c01a2",
    "title": "Which programming language did I say I prefer? One sentence.",
    "updatedAt": "2026-12-13T14:23:47.113Z"
  },
  {
    "id": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "title": "I am a beginner and my preferred language is JavaScript. Explain closures with a small example.",
    "updatedAt": "2026-12-13T14:23:43.227Z"
  }
]
````

Check: newest two are the second then first conversation: **PASS**

## Read an existing conversation / unknown / invalid ID

Expected: ordered messages / HTTP 404 / HTTP 400

GET /api/conversations/8b6a49ea-9285-48dd-a811-fccf09fde75a/messages: expected HTTP 200, got **200**

Response:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "messages": [
    {
      "role": "user",
      "content": "I am a beginner and my preferred language is JavaScript. Explain closures with a small example."
    },
    {
      "role": "assistant",
      "content": "A **closure** is a function that \"remembers\" the variables outside of it, even after the outer function has finished running. \n\nThink of it like a backpack the function carries around with it!\n\nHere is a quick JavaScript example:\n\n```javascript\nfunction createGreeter(name) {\n  // 'name' is in the outer function\n  return function() {\n    console.log(\"Hello, \" + name + \"!\");\n  };\n}\n\nconst sayHelloToAlice = createGreeter(\"Alice\");\n\n// Even though createGreeter finished, the inner function \n// still remembers \"Alice\" inside its backpack.\nsayHelloToAlice(); // Output: Hello, Alice!\n```\n\nHere, the inner function forms a closure over the variable `name`. \n\nWould you like to try modifying this example, or does this make sense?"
    },
    {
      "role": "user",
      "content": "Simplify the previous example even more."
    },
    {
      "role": "assistant",
      "content": "Here is an even simpler way to look at it. \n\nIn this example, the inner function uses a variable `x` from the outer function:\n\n```javascript\nfunction outer() {\n  let x = 10; // This goes into the inner function's backpack\n\n  return function inner() {\n    console.log(x);\n  };\n}\n\nconst myClosure = outer();\nmyClosure(); // Output: 10\n```\n\nEven though `outer()` is completely done running, `inner()` still remembers what `x` was. \n\nDoes this simpler version help clear things up?"
    },
    {
      "role": "user",
      "content": "Which programming language did I say I prefer? One sentence."
    },
    {
      "role": "assistant",
      "content": "You said your preferred language is JavaScript."
    }
  ]
}
````

Check: 6 messages alternating user/assistant: **PASS**

GET /api/conversations/d314d6f4-bda2-45e6-aa1d-abaeb56f3c87/messages: expected HTTP 404, got **404**

Response:

````text
{
  "error": "Conversation not found"
}
````

GET /api/conversations/bad%20id!/messages: expected HTTP 400, got **400**

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "id",
      "message": "must be 1-100 letters, digits, hyphens or underscores"
    }
  ]
}
````

POST /api/tutor/chat: expected HTTP 400, got **400**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": " "
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "prompt",
      "message": "must not be blank"
    }
  ]
}
````

## Provider failure (simulated outage, in-process app on the same database)

Expected: HTTP 502; no new turn written

POST /api/tutor/chat: expected HTTP 502, got **502**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": "This request fails"
}
````

Response:

````text
{
  "error": "The AI service failed. Please try again."
}
````

Check: counts unchanged (conversations with this ID: 1, messages: 6): **PASS**

## Synthetic database records

Expected: Conversation and Message documents as stored (content shortened)

Conversation:

```json
{
  "_id": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "createdAt": "2026-12-13T14:23:33.621Z",
  "title": "I am a beginner and my preferred language is JavaScript. Explain closures with a small example.",
  "updatedAt": "2026-12-13T14:23:43.227Z"
}
```

Messages:

```json
[
  {
    "_id": "6b1eaa657a54f855da7037dd",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "user",
    "content": "I am a beginner and my preferred language is JavaScript. Exp...",
    "createdAt": "2026-12-13T14:23:33.699Z",
    "updatedAt": "2026-12-13T14:23:33.699Z"
  },
  {
    "_id": "6b1eaa657a54f855da7037de",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "assistant",
    "content": "A **closure** is a function that \"remembers\" the variables o...",
    "createdAt": "2026-12-13T14:23:33.700Z",
    "updatedAt": "2026-12-13T14:23:33.700Z"
  },
  {
    "_id": "6b1eaa6a7a54f855da7037e1",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "user",
    "content": "Simplify the previous example even more.",
    "createdAt": "2026-12-13T14:23:38.020Z",
    "updatedAt": "2026-12-13T14:23:38.020Z"
  },
  {
    "_id": "6b1eaa6a7a54f855da7037e2",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "assistant",
    "content": "Here is an even simpler way to look at it. \n\nIn this example...",
    "createdAt": "2026-12-13T14:23:38.020Z",
    "updatedAt": "2026-12-13T14:23:38.020Z"
  },
  {
    "_id": "6b1eaa6f47ed92a43afe38d4",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "user",
    "content": "Which programming language did I say I prefer? One sentence.",
    "createdAt": "2026-12-13T14:23:43.258Z",
    "updatedAt": "2026-12-13T14:23:43.258Z"
  },
  {
    "_id": "6b1eaa6f47ed92a43afe38d5",
    "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
    "role": "assistant",
    "content": "You said your preferred language is JavaScript.",
    "createdAt": "2026-12-13T14:23:43.258Z",
    "updatedAt": "2026-12-13T14:23:43.258Z"
  }
]
```

Retrieval for the model: `Message.find({ conversationId }, { role: 1, content: 1 }).sort({ createdAt: 1, _id: 1 }).lean()`, mapped to `{ role, content }`, placed between the system prompt and the new user prompt.

Check: compound index conversationId_1_createdAt_1__id_1 exists: **PASS**

## Database unavailable

Expected: controlled HTTP 500; no false success

POST /api/tutor/chat: expected HTTP 500, got **500**

Request body:

````text
{
  "conversationId": "8b6a49ea-9285-48dd-a811-fccf09fde75a",
  "prompt": "Is anyone there?"
}
````

Response:

````text
{
  "error": "A database or server error occurred. The message was not saved."
}
````

GET /api/conversations: expected HTTP 500, got **500**

Response:

````text
{
  "error": "A database or server error occurred. The message was not saved."
}
````
