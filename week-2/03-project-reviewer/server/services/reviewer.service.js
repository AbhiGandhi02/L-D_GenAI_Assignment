import { invokeText } from "../../../shared/llm.js";
import { HttpError } from "../../../shared/http.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewPrompt } from "../prompts/reviewer.prompt.js";

/** Generate a draft. Fails with 502 (and nothing is saved) unless every criterion is addressed. */
export async function draftReview(llm, rubric, submission) {
  const text = await invokeText(llm, [
    { role: "system", content: REVIEWER_SYSTEM_PROMPT },
    { role: "user", content: buildReviewPrompt(rubric, submission) },
  ]);
  const lower = text.toLowerCase();
  const missing = rubric.criteria.filter((c) => !lower.includes(c.name.toLowerCase())).map((c) => c.name);
  if (missing.length) {
    throw new HttpError(502, `The AI draft skipped rubric criteria (${missing.join(", ")}). Please generate again.`);
  }
  return text;
}
