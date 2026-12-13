import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { HttpError, idParam } from "../../../shared/http.js";

function fields(body = {}) {
  const { subject, topics, deadline, hoursPerDay, proficiency, status } = body;
  return Object.fromEntries(
    Object.entries({ subject, topics, deadline, hoursPerDay, proficiency, status }).filter(([, v]) => v !== undefined),
  );
}

export async function listGoals(_req, res) {
  res.json(await StudyGoal.find().sort({ createdAt: -1 }));
}

export async function createGoal(req, res) {
  res.status(201).json(await StudyGoal.create(fields(req.body)));
}

export async function updateGoal(req, res) {
  const goal = await StudyGoal.findByIdAndUpdate(idParam(req), fields(req.body), { new: true, runValidators: true });
  if (!goal) throw new HttpError(404, "Goal not found");
  res.json(goal);
}

export async function deleteGoal(req, res) {
  const id = idParam(req);
  if (await StudyPlan.exists({ goalId: id })) throw new HttpError(409, "Delete associated plans first");
  if (!(await StudyGoal.findByIdAndDelete(id))) throw new HttpError(404, "Goal not found");
  res.status(204).end();
}
