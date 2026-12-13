import { invokeText } from "../../../shared/llm.js";
import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from "../prompts/GoalPrompt.js";

/** Ask the shared LangChain model for a plan. Never touches the database. */
export function generateStudyPlan(llm, goal, window) {
  return invokeText(llm, [
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: buildStudyPlannerPrompt(goal, window) },
  ]);
}

/**
 * Soft checks on the model's text. A prompt cannot enforce limits, so the application reports
 * what it can detect (e.g. extra days) for the student to see before confirming.
 */
export function reviewPlanText(text, window) {
  const warnings = [];
  const dayNumbers = [...text.matchAll(/^\W*Day\s+(\d+)/gim)].map((m) => Number(m[1]));
  const highest = Math.max(0, ...dayNumbers);
  if (highest > window.days) warnings.push(`The plan mentions Day ${highest}, but only ${window.days} day(s) are available.`);
  if (highest && highest < window.days) warnings.push(`The plan stops at Day ${highest} of ${window.days}.`);
  return warnings;
}
