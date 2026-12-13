import StudyPlan from "../models/StudyPlan.js";
import StudyGoal from "../models/StudyGoal.js";
import { HttpError, idParam } from "../../../shared/http.js";

export async function listPlans(_req, res) {
  res.json(await StudyPlan.find().populate("goalId", "subject").sort({ createdAt: -1 }));
}

export async function getPlan(req, res) {
  const plan = await StudyPlan.findById(idParam(req)).populate("goalId", "subject");
  if (!plan) throw new HttpError(404, "Plan not found");
  res.json(plan);
}

export async function createPlan(req, res) {
  const { goalId, title, generatedPlan, tasks = [] } = req.body ?? {};
  if (!(await StudyGoal.exists({ _id: goalId }))) throw new HttpError(404, "Goal not found");
  res.status(201).json(await StudyPlan.create({ goalId, title, generatedPlan, tasks, source: "manual" }));
}

export async function updatePlan(req, res) {
  const { title, generatedPlan, tasks } = req.body ?? {};
  const updates = Object.fromEntries(Object.entries({ title, generatedPlan, tasks }).filter(([, v]) => v !== undefined));
  const plan = await StudyPlan.findByIdAndUpdate(idParam(req), updates, { new: true, runValidators: true });
  if (!plan) throw new HttpError(404, "Plan not found");
  res.json(plan);
}

export async function deletePlan(req, res) {
  if (!(await StudyPlan.findByIdAndDelete(idParam(req)))) throw new HttpError(404, "Plan not found");
  res.status(204).end();
}
