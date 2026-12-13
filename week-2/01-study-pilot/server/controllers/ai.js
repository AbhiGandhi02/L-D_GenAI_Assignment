import { randomUUID } from "node:crypto";
import { z } from "zod";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan, { MAX_PLAN_LENGTH } from "../models/StudyPlan.js";
import { planWindow } from "../lib/schedule.js";
import { generateStudyPlan, reviewPlanText } from "../services/planner.service.js";
import { HttpError, objectId, parse, text } from "../../../shared/http.js";

// Generation and persistence used to be one step (/plans/generate). They are now split:
// preview generates without writing; confirm writes the student-approved draft without calling the model.

const previewSchema = z.object({ goalId: objectId });
const confirmSchema = z.object({
  goalId: objectId,
  goalVersion: z.iso.datetime({ offset: true, message: "must be the goalVersion returned by preview" }),
  generatedPlan: text(MAX_PLAN_LENGTH),
  previewId: z.uuid().optional(), // bonus: idempotency key from preview
});

async function findGoal(goalId) {
  const goal = await StudyGoal.findById(goalId);
  if (!goal) throw new HttpError(404, "Study goal not found");
  return goal;
}

export function createPlanAiController({ llm, now = () => new Date() }) {
  return {
    /** POST /api/plans/preview: never creates a database record. */
    async preview(req, res) {
      const { goalId } = parse(previewSchema, req.body);
      const goal = await findGoal(goalId);
      const window = planWindow(goal, now()); // 400 before any model call
      const generatedPlan = await generateStudyPlan(llm, goal, window); // 502 on failure / empty
      res.json({
        goalId: goal.id,
        days: window.days,
        availableHours: window.availableHours,
        goalVersion: goal.updatedAt.toISOString(),
        generatedPlan,
        previewId: randomUUID(),
        warnings: reviewPlanText(generatedPlan, window),
      });
    },

    /** POST /api/plans/confirm: saves the approved draft; the model is not called again. */
    async confirm(req, res) {
      const input = parse(confirmSchema, req.body);
      const goal = await findGoal(input.goalId);

      if (input.previewId) {
        const existing = await StudyPlan.findOne({ previewId: input.previewId });
        if (existing) return res.status(200).json(existing); // duplicate click: no second plan
      }
      if (new Date(input.goalVersion).getTime() !== goal.updatedAt.getTime()) {
        throw new HttpError(409, "The goal changed after this preview. Generate a new preview before saving.");
      }
      planWindow(goal, now()); // the date may have moved on since the preview

      try {
        const plan = await StudyPlan.create({
          goalId: goal._id,
          title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
          generatedPlan: input.generatedPlan,
          source: "ai",
          previewId: input.previewId,
          tasks: [],
        });
        return res.status(201).json(plan);
      } catch (error) {
        if (error.code === 11000 && input.previewId) {
          return res.status(200).json(await StudyPlan.findOne({ previewId: input.previewId }));
        }
        throw error;
      }
    },
  };
}
