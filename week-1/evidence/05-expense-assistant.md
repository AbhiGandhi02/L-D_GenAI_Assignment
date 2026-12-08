# Acceptance run: 05-expense-assistant

2026-12-08T20:24:25.177Z | model: gemini-3.5-flash-lite

## How much have I spent?

Expected: INR 13,500. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "How much have I spent?"
}
````

Response:

````text
You have spent a total of INR 13,500 this month.
````

Tool log:

````text
[tool call]   get_total_expenses {}
[tool result] get_total_expenses {"currency":"INR","total":13500}
````

## How much did I spend on food?

Expected: INR 2,200. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "How much did I spend on food?"
}
````

Response:

````text
You spent INR 2,200 on food.
````

Tool log:

````text
[tool call]   get_category_expenses {"category":"food"}
[tool result] get_category_expenses {"found":true,"currency":"INR","category":"food","amount":2200}
````

## Which category is highest?

Expected: Shopping. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "Which category is highest?"
}
````

Response:

````text
The highest spending category is shopping at INR 5,500.
````

Tool log:

````text
[tool call]   get_expense_breakdown {}
[tool result] get_expense_breakdown {"currency":"INR","total":13500,"categories":[{"category":"shopping","amount":5500,"percentOfTotal":40.7},{"category":"food","amount":2200,"percentOfTotal":16.3},{"category":"entertainment","amount":2200,"percentOfTotal":16.3},{"category":"travel","amount":1800,"percentOfTotal":13.3},{"category":"ut...
````

## How much budget remains?

Expected: INR 6,500. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "How much budget remains?"
}
````

Response:

````text
Your monthly budget is INR 20,000, and you have spent INR 13,500 so far. This leaves a remaining balance of INR 6,500.
````

Tool log:

````text
[tool call]   get_budget_status {}
[tool result] get_budget_status {"currency":"INR","budget":20000,"total":13500,"remaining":6500,"overBudget":false}
````

## Can I spend another INR 8,000?

Expected: Exceeds budget by INR 1,500. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "Can I spend another INR 8,000?"
}
````

Response:

````text
Your total budget is INR 20,000 and you have spent INR 13,500 so far, leaving a remaining balance of INR 6,500. Spending INR 8,000 is not within your current budget and would exceed it by INR 1,500.
````

Tool log:

````text
[tool call]   get_budget_status {"proposedAmount":8000}
[tool result] get_budget_status {"currency":"INR","budget":20000,"total":13500,"remaining":6500,"overBudget":false,"proposedPurchase":{"amount":8000,"withinBudget":false,"remainingAfter":0,"exceedsBudgetBy":1500}}
````

## How can I reduce expenses?

Expected: Suggestions grounded in the breakdown. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "How can I reduce expenses?"
}
````

Response:

````text
Your total spending is INR 13,500, with your highest expense being in the shopping category at INR 5,500, followed by food at INR 2,200 and entertainment at INR 2,200. To reduce your expenses, you could consider cutting back on shopping or finding ways to lower your food and entertainment costs.
````

Tool log:

````text
[tool call]   get_expense_breakdown {}
[tool result] get_expense_breakdown {"currency":"INR","total":13500,"categories":[{"category":"shopping","amount":5500,"percentOfTotal":40.7},{"category":"food","amount":2200,"percentOfTotal":16.3},{"category":"entertainment","amount":2200,"percentOfTotal":16.3},{"category":"travel","amount":1800,"percentOfTotal":13.3},{"category":"ut...
````

## How much did I spend on rent?

Expected: No recorded category. HTTP 200; got 200.

Request: POST /expenses/chat

````text
{
  "prompt": "How much did I spend on rent?"
}
````

Response:

````text
No expenses are recorded for rent.
````

Tool log:

````text
[tool call]   get_category_expenses {"category":"rent"}
[tool result] get_category_expenses {"found":false,"message":"No expenses are recorded under \"rent\".","recordedCategories":["shopping","food","entertainment","travel","utilities"]}
````

## Empty prompt

Expected: HTTP 400. HTTP 400; got 400.

Request: POST /expenses/chat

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
