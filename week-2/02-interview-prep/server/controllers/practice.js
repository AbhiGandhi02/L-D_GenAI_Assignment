import { z } from "zod";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview, { RUBRICS } from "../models/AnswerReview.js";
import { generateQuestions } from "../services/interviewer.service.js";
import { evaluateAnswer } from "../services/evaluator.service.js";
import { findProfile } from "./profiles.js";
import { objectId, parse, text } from "../../../shared/http.js";

const generateSchema = z.object({
  profileId: objectId,
  questionCount: z.number().int().min(1).max(10),
});
const reviewSchema = z.object({
  profileId: objectId,
  question: text(1000),
  answer: text(8000),
  rubric: z.enum(RUBRICS).default("conceptual"),
});

// Order everywhere: validate (400) -> load saved profile (404) -> model (502) -> save (500 on DB failure).

export function createPracticeController({ llm }) {
  return {
    async generate(req, res) {
      const { profileId, questionCount } = parse(generateSchema, req.body);
      const profile = await findProfile(profileId);
      const { questionsText, questions } = await generateQuestions(llm, profile, questionCount);
      const set = await PracticeSet.create({ profileId, questionCount, questionsText, questions });
      res.status(201).json(set);
    },

    async review(req, res) {
      const attempt = parse(reviewSchema, req.body);
      const profile = await findProfile(attempt.profileId);
      const feedback = await evaluateAnswer(llm, profile, attempt);
      const review = await AnswerReview.create({ ...attempt, feedback });
      res.status(201).json(review);
    },
  };
}
