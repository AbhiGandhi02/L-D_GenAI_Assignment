// Deterministic business logic. No AI here: the same data always gives the same numbers.

const currency = "INR";
export const normalizeCategory = (category) => category.trim().toLowerCase();

export function getTotal(expenses) {
  return { currency, total: expenses.reduce((sum, { amount }) => sum + amount, 0) };
}

export function getBreakdown(expenses) {
  const { total } = getTotal(expenses);
  const totals = new Map();
  for (const { category, amount } of expenses) totals.set(category, (totals.get(category) ?? 0) + amount);

  const categories = [...totals]
    .map(([category, amount]) => ({ category, amount, percentOfTotal: Math.round((amount / total) * 1000) / 10 }))
    .sort((a, b) => b.amount - a.amount);
  return { currency, total, categories, highestCategory: categories[0]?.category ?? null };
}

export function getCategory(expenses, requested) {
  const category = normalizeCategory(requested);
  const { categories } = getBreakdown(expenses);
  const match = categories.find((entry) => entry.category === category);
  return match
    ? { found: true, currency, category, amount: match.amount }
    : {
        found: false,
        message: `No expenses are recorded under "${category}".`,
        recordedCategories: categories.map((entry) => entry.category),
      };
}

export function getBudgetStatus(expenses, budget, proposedAmount) {
  const { total } = getTotal(expenses);
  const remaining = budget - total;
  const status = { currency, budget, total, remaining, overBudget: remaining < 0 };
  if (proposedAmount === undefined) return status;

  const remainingAfter = remaining - proposedAmount;
  return {
    ...status,
    proposedPurchase: {
      amount: proposedAmount,
      withinBudget: remainingAfter >= 0,
      remainingAfter: Math.max(remainingAfter, 0),
      exceedsBudgetBy: Math.max(-remainingAfter, 0),
    },
  };
}
