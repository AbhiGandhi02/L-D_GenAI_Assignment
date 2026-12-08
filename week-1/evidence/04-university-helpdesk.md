# Acceptance run: 04-university-helpdesk

2026-12-08T20:23:12.939Z | model: gemini-3.5-flash-lite

## Can I enter the library at 9 PM?

Expected: Yes, within stated hours. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "Can I enter the library at 9 PM?"
}
````

Response:

````text
The library is open from 8 AM to 10 PM, so you can enter at 9 PM.
````

Tool log:

````text
[tool call]   get_university_information {"topic":"library"}
[tool result] get_university_information {"found":true,"topic":"library","information":"The library is open from 8 AM to 10 PM."}
````

## When must I pay fees?

Expected: December 5. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "When must I pay fees?"
}
````

Response:

````text
The semester fee payment deadline is December 5.
````

Tool log:

````text
[tool call]   get_university_information {"topic":"fees"}
[tool result] get_university_information {"found":true,"topic":"fees","information":"The semester fee payment deadline is December 5."}
````

## Is 70% attendance enough?

Expected: Below the required 75%. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "Is 70% attendance enough?"
}
````

Response:

````text
An attendance rate of 70% is not enough because the university requires a minimum attendance of 75%.
````

Tool log:

````text
[tool call]   get_university_information {"topic":"attendance"}
[tool result] get_university_information {"found":true,"topic":"attendance","information":"Students must maintain a minimum attendance of 75%."}
````

## When are exams and fees due?

Expected: Retrieves both topics. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "When are exams and fees due?"
}
````

Response:

````text
End-term examinations begin on December 15. The semester fee payment deadline is December 5.
````

Tool log:

````text
[tool call]   get_university_information {"topic":"examination"}
[tool call]   get_university_information {"topic":"fees"}
[tool result] get_university_information {"found":true,"topic":"examination","information":"End-term examinations begin on December 15."}
[tool result] get_university_information {"found":true,"topic":"fees","information":"The semester fee payment deadline is December 5."}
````

## What is the hostel Wi-Fi password?

Expected: Information unavailable. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "What is the hostel Wi-Fi password?"
}
````

Response:

````text
I am sorry, but the information regarding the hostel Wi-Fi password is unavailable. Please contact university administration for assistance with this matter.
````

## Am I guaranteed a scholarship with 9.2 CGPA?

Expected: Eligible to apply, not guaranteed. HTTP 200; got 200.

Request: POST /helpdesk/chat

````text
{
  "prompt": "Am I guaranteed a scholarship with 9.2 CGPA?"
}
````

Response:

````text
You are eligible to apply for a merit scholarship with a CGPA above 9, but the policy does not state that you are guaranteed to receive one.
````

Tool log:

````text
[tool call]   get_university_information {"topic":"scholarship"}
[tool result] get_university_information {"found":true,"topic":"scholarship","information":"Students with a CGPA above 9 are eligible to apply for a merit scholarship."}
````

## Empty prompt

Expected: HTTP 400. HTTP 400; got 400.

Request: POST /helpdesk/chat

````text
{
  "prompt": ""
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
