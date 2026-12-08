import assert from "node:assert/strict";
import test from "node:test";
import { fakeModel } from "langchain";
import { createApp } from "../05-expense-assistant/app.js";
import { expenses } from "../05-expense-assistant/data.js";
import { getBreakdown, getBudgetStatus, getCategory, getTotal } from "../05-expense-assistant/expenses.js";
import { createExpenseTools } from "../05-expense-assistant/tools.js";
import { ai, post, silent } from "./helpers.js";

test("05 matches the assignment's reference values", () => {
  assert.equal(getTotal(expenses).total, 13500);
  const breakdown = getBreakdown(expenses);
  assert.deepEqual(Object.fromEntries(breakdown.categories.map((c) => [c.category, c.amount])), {
    food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800,
  });
  assert.equal(breakdown.highestCategory, "shopping");
  assert.equal(getCategory(expenses, " FOOD ").amount, 2200);
  assert.equal(getBudgetStatus(expenses, 20000).remaining, 6500);
});

test("05 handles unknown categories, empty data and over-budget cases", () => {
  assert.equal(getCategory(expenses, "rent").found, false);
  assert.deepEqual(getBreakdown([]), { currency: "INR", total: 0, categories: [], highestCategory: null });
  assert.equal(getBudgetStatus(expenses, 20000, 8000).proposedPurchase.exceedsBudgetBy, 1500);
  assert.equal(getBudgetStatus(expenses, 20000, 6500).proposedPurchase.withinBudget, true);
  assert.equal(getBudgetStatus(expenses, 10000).overBudget, true);
});

test("05 tools run independently and validate input", async () => {
  const tools = Object.fromEntries(createExpenseTools({ expenses, budget: 20000 }).map((t) => [t.name, t]));
  assert.match(await tools.get_total_expenses.invoke({}), /13500/);
  assert.match(await tools.get_expense_breakdown.invoke({}), /shopping/);
  assert.match(await tools.get_budget_status.invoke({ proposedAmount: 8000 }), /"exceedsBudgetBy":1500/);
  await assert.rejects(tools.get_category_expenses.invoke({}));
  for (const amount of [0, -5]) await assert.rejects(tools.add_expense.invoke({ category: "food", amount }));
});

test("05 writes only the exact expense the client authorized, once", async () => {
  const add = { name: "add_expense", args: { category: "Food", amount: 100 } };
  const total = { name: "get_total_expenses", args: {} };
  const finalTotal = async (body, calls) => {
    const llm = fakeModel().respondWithTools(calls).respondWithTools([total]).respond(ai("done"));
    const { status } = await post(createApp({ llm, log: silent }), "/expenses/chat", { prompt: "add it", ...body });
    assert.equal(status, 200);
    return JSON.parse(llm.calls[2].messages.at(-1).text).total;
  };
  assert.equal(await finalTotal({}, [add]), 13500);
  assert.equal(await finalTotal({ authorizedExpense: { category: "food", amount: 99 } }, [add]), 13500);
  assert.equal(await finalTotal({ authorizedExpense: { category: "food", amount: 100 } }, [add, add]), 13600);
  assert.equal(getTotal(expenses).total, 13500); // starter data is never mutated
});

test("05 rejects invalid requests", async () => {
  const llm = fakeModel();
  for (const body of [{}, { prompt: "" }, { prompt: "x", authorizedExpense: { category: "food", amount: -1 } }]) {
    assert.equal((await post(createApp({ llm, log: silent }), "/expenses/chat", body)).status, 400);
  }
  assert.equal(llm.callCount, 0);
});
