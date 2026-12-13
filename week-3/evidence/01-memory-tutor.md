# Acceptance run: 01-memory-tutor

2026-12-13T14:22:21.026Z | model: gemini-3.5-flash-lite

## Stage 1 - stateless: system + current message only

Expected: the follow-up cannot be answered: the model never sees the first message

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-1",
  "prompt": "My preferred language is JavaScript. Please remember it."
}
````

Response:

````text
conversationId: chat-1

Got it! Your preferred language is JavaScript. 

Whenever you are ready, let me know what you'd like to learn first, and we can take it one small step at a time!
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-1",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: chat-1

You have not mentioned your preferred programming language yet in our conversation!
````

Model input trace (terminal log, sanitized):

````text
[model input] mode=stateless id=chat-1 | system(tutor rules) -> user("My preferred language is JavaScript. Please r...")
[model input] mode=stateless id=chat-1 | system(tutor rules) -> user("Which programming language did I say I prefer...")
````

## Stage 2 - one global array: shared-history risk

Expected: chat B is told nothing, yet its model input contains chat A's message

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "student-A",
  "prompt": "My preferred language is JavaScript. Please remember it."
}
````

Response:

````text
conversationId: student-A

Got it! I have noted that your preferred programming language is JavaScript. 

Whenever you are ready, let me know what you would like to learn first, and we will take it one step at a time!
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "student-B",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: student-B

You said your preferred programming language is JavaScript.
````

Model input trace (terminal log, sanitized):

````text
[model input] mode=array id=student-A | system(tutor rules) -> user("My preferred language is JavaScript. Please r...")
[model input] mode=array id=student-B | system(tutor rules) -> user("My preferred language is JavaScript. Please r...") -> assistant("Got it! I have noted that your preferred prog...") -> user("Which programming language did I say I prefer...")
````

Check: B's model input contained A's message (the array bug): **PASS**

B's answer: "You said your preferred programming language is JavaScript." (B never stated a preference).

## Stage 3 - Map: chat A recalls JavaScript

Expected: recalls JavaScript

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-A",
  "prompt": "My preferred language is JavaScript. Please remember it."
}
````

Response:

````text
conversationId: chat-A

Got it! I have noted that your preferred language is JavaScript. 

Whenever you are ready, let me know what you would like to learn first, and we will take it one small step at a time!
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-A",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: chat-A

You said you prefer JavaScript.
````

Check: answer mentions JavaScript: **PASS**

Model input trace (terminal log, sanitized):

````text
[model input] mode=map id=chat-A | system(tutor rules) -> user("My preferred language is JavaScript. Please r...")
[model input] mode=map id=chat-A | system(tutor rules) -> user("My preferred language is JavaScript. Please r...") -> assistant("Got it! I have noted that your preferred lang...") -> user("Which programming language did I say I prefer...")
````

## Stage 3 - Map: chat B recalls Python, not A's information

Expected: recalls Python; A's message absent from B's input

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-B",
  "prompt": "My preferred language is Python. Please remember it."
}
````

Response:

````text
conversationId: chat-B

Got it! I will remember that your preferred language is Python. 

Whenever you are ready, just let me know what you would like to learn next!
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-B",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: chat-B

You said your preferred language is Python.
````

Check: answer mentions Python and not JavaScript: **PASS**

Check: B's model input has no JavaScript message: **PASS**

Model input trace (terminal log, sanitized):

````text
[model input] mode=map id=chat-B | system(tutor rules) -> user("My preferred language is Python. Please remem...")
[model input] mode=map id=chat-B | system(tutor rules) -> user("My preferred language is Python. Please remem...") -> assistant("Got it! I will remember that your preferred l...") -> user("Which programming language did I say I prefer...")
````

## Ask to simplify the previous example

Expected: uses the previous assistant message (visible in the model input)

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "closures-1",
  "prompt": "I am a beginner learning closures. Explain with a small example."
}
````

Response:

````text
conversationId: closures-1

Hello! I would love to help you learn about closures. 

A **closure** is a function that "remembers" the variables around it, even after the outer function has finished running. 

Since you haven't mentioned a preferred programming language yet, let's use JavaScript. Here is a simple example:

```javascript
function createGreeter(name) {
  // 'name' is a variable in the outer function
  return function() {
    console.log("Hello, " + name + "!");
  };
}

// We save the inner function in a variable
const sayHelloToAlice = createGreeter("Alice");

// Even though createGreeter finished running, the closure remembers "Alice"
sayHelloToAlice(); // Output: Hello, Alice!
```

In this example, the inner function forms a closure over the variable `name`. 

Would you like to try modifying this example, or see how it works in another language?
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "closures-1",
  "prompt": "Simplify the previous example even more."
}
````

Response:

````text
conversationId: closures-1

Here is an even simpler example in JavaScript:

```javascript
function makeAdder(x) {
  return function(y) {
    return x + y; // It remembers 'x'
  };
}

const addFive = makeAdder(5);

console.log(addFive(3)); // Output: 8
```

Here, `addFive` is a closure. It remembers that `x` is `5`, even though `makeAdder` has already finished running. When we pass `3` as `y`, it adds them together!
````

Model input trace (terminal log, sanitized):

````text
[model input] mode=map id=closures-1 | system(tutor rules) -> user("I am a beginner learning closures. Explain wi...")
[model input] mode=map id=closures-1 | system(tutor rules) -> user("I am a beginner learning closures. Explain wi...") -> assistant("Hello! I would love to help you learn about c...") -> user("Simplify the previous example even more.")
````

Check: second input = system -> user -> assistant -> user: **PASS**

## Clear chat A, then chat again with the same ID

Expected: HTTP 204; A's next request has empty previous history

DELETE /api/tutor/conversations/chat-A: expected HTTP 204, got **204**

Response:

````text
null
````

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-A",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: chat-A

You did not mention your preferred programming language in our conversation yet.
````

Model input trace (terminal log, sanitized):

````text
[model input] mode=map id=chat-A | system(tutor rules) -> user("Which programming language did I say I prefer...")
````

Check: A's input is system + current message only: **PASS**

## Chat B after clearing A

Expected: B's history unaffected

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "chat-B",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: chat-B

You said you prefer Python.
````

Model input trace (terminal log, sanitized):

````text
[model input] mode=map id=chat-B | system(tutor rules) -> user("My preferred language is Python. Please remem...") -> assistant("Got it! I will remember that your preferred l...") -> user("Which programming language did I say I prefer...") -> assistant("You said your preferred language is Python.") -> user("Which programming language did I say I prefer...")
````

Check: B still recalls Python: **PASS**

## Missing ID / empty prompt / invalid ID

Expected: HTTP 400, no model call

POST /api/tutor/chat: expected HTTP 400, got **400**

Request body:

````text
{
  "prompt": "hi"
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "conversationId",
      "message": "Invalid input: expected string, received undefined"
    }
  ]
}
````

POST /api/tutor/chat: expected HTTP 400, got **400**

Request body:

````text
{
  "conversationId": "chat-A",
  "prompt": "   "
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

POST /api/tutor/chat: expected HTTP 400, got **400**

Request body:

````text
{
  "conversationId": "has spaces!",
  "prompt": "hi"
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "conversationId",
      "message": "must be 1-100 letters, digits, hyphens or underscores"
    }
  ]
}
````

Check: no model input logged: **PASS**

## Model failure (simulated provider outage)

Expected: HTTP 502; successful-turn history unchanged

POST /api/tutor/chat: expected HTTP 502, got **502**

Request body:

````text
{
  "conversationId": "chat-B",
  "prompt": "This request fails"
}
````

Response:

````text
{
  "error": "The AI service failed. Please try again."
}
````

Check: chat-B history unchanged (6 messages): **PASS**

## Restart the backend (real server process)

Expected: after a restart the Map is empty, so the preference is forgotten

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "restart-demo",
  "prompt": "My preferred language is JavaScript. Please remember it."
}
````

Response:

````text
conversationId: restart-demo

Got it! I have saved your preferred language as **JavaScript**. 

Whenever you are ready, let me know what you would like to learn first, and we will take it one step at a time!
````

Server process stopped and started again.

POST /api/tutor/chat: expected HTTP 200, got **200**

Request body:

````text
{
  "conversationId": "restart-demo",
  "prompt": "Which programming language did I say I prefer? Answer in one sentence."
}
````

Response:

````text
conversationId: restart-demo

You have not mentioned your preferred programming language yet in our conversation!
````

Server terminal after restart:

````text
[model input] mode=map id=restart-demo | system(tutor rules) -> user("Which programming language did I say I prefer...")
````

Check: the restarted server sent no history: **PASS**
