import { tool } from "langchain";
import { z } from "zod";
import { getBreakdown, getBudgetStatus, getCategory, getTotal, normalizeCategory } from "./expenses.js";

export function createExpenseTools({ expenses, budget }) {
  const getTotalExpenses = tool(() => JSON.stringify(getTotal(expenses)), {
    name: "get_total_expenses",
    description: "Get the total amount spent this month across all categories.",
    schema: z.object({}),
  });

  const getCategoryExpenses = tool(({ category }) => JSON.stringify(getCategory(expenses, category)), {
    name: "get_category_expenses",
    description: "Get the amount spent in one category. Reports found=false if nothing is recorded for it.",
    schema: z.object({ category: z.string().describe("One spending category, for example food, travel or rent") }),
  });

  const getExpenseBreakdown = tool(() => JSON.stringify(getBreakdown(expenses)), {
    name: "get_expense_breakdown",
    description:
      "Get spending grouped by category, highest first. Use it to compare categories or to give saving suggestions.",
    schema: z.object({}),
  });

  const getBudget = tool(({ proposedAmount }) => JSON.stringify(getBudgetStatus(expenses, budget, proposedAmount)), {
    name: "get_budget_status",
    description:
      "Get the monthly budget, total spent and remaining balance. To check whether a purchase is affordable, pass its amount as proposedAmount.",
    schema: z.object({
      proposedAmount: z.number().min(0).optional().describe("Amount in INR of a purchase the user is considering"),
    }),
  });

  // Bonus. The permission check is in code: the write must match the expense that the
  // client authorized in this request's body, and each authorization works once.
  const addExpense = tool(
    ({ category, amount }, config) => {
      const authorization = config?.configurable?.expenseAuthorization;
      const authorized =
        authorization &&
        !authorization.used &&
        normalizeCategory(authorization.category) === normalizeCategory(category) &&
        authorization.amount === amount;
      if (!authorized) {
        return JSON.stringify({
          added: false,
          message:
            "Not authorized. Nothing was saved. The user must resend the request with authorizedExpense set to this exact category and amount.",
        });
      }
      authorization.used = true;
      const id = Math.max(0, ...expenses.map((expense) => expense.id)) + 1;
      const expense = { id, category: normalizeCategory(category), amount };
      expenses.push(expense);
      return JSON.stringify({ added: true, expense, note: "Stored in memory only; it resets when the server restarts." });
    },
    {
      name: "add_expense",
      description: "Record a new expense. Call it only when the user explicitly asks to add or record one.",
      schema: z.object({
        category: z.string().min(1).describe("Category of the expense"),
        // refine rather than positive(): some providers reject exclusiveMinimum in tool schemas
        amount: z.number().refine((n) => Number.isFinite(n) && n > 0, "must be positive").describe("Positive amount in INR"),
      }),
    },
  );

  return [getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudget, addExpense];
}
