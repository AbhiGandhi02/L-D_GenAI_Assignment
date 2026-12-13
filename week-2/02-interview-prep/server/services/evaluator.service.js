import { invokeText } from "../../../shared/llm.js";
import { EVALUATOR_SYSTEM_PROMPT, buildEvaluationPrompt } from "../prompts/evaluator.prompt.js";

export function evaluateAnswer(llm, profile, attempt) {
  return invokeText(llm, [
    { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
    { role: "user", content: buildEvaluationPrompt(profile, attempt) },
  ]);
}
