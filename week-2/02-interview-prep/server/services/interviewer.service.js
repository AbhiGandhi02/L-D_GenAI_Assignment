import { invokeText } from "../../../shared/llm.js";
import { HttpError } from "../../../shared/http.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildQuestionPrompt } from "../prompts/interviewer.prompt.js";

/** Numbered lines -> question strings. */
export function parseQuestions(text) {
  return text
    .split("\n")
    .map((line) => line.match(/^\s*\d+[.)]\s+(.+)$/)?.[1]?.trim())
    .filter(Boolean);
}

export async function generateQuestions(llm, profile, count) {
  const questionsText = await invokeText(llm, [
    { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
    { role: "user", content: buildQuestionPrompt(profile, count) },
  ]);
  const questions = parseQuestions(questionsText);
  // The prompt asks for N questions; the application checks it before anything is saved.
  if (questions.length !== count) {
    throw new HttpError(502, `The AI returned ${questions.length} question(s) instead of ${count}. Please try again.`);
  }
  return { questionsText, questions };
}
