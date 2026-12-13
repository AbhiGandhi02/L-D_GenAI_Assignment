import { z } from "zod";
import Rubric from "../models/Rubric.js";
import { parse, text } from "../../../shared/http.js";

const rubricSchema = z.object({
  title: text(120),
  criteria: z.array(z.object({ name: text(80), description: text(500) })).min(1, "add at least one criterion").max(12),
  assignmentInstructions: text(5000),
});

export async function createRubric(req, res) {
  res.status(201).json(await Rubric.create(parse(rubricSchema, req.body)));
}

export async function listRubrics(_req, res) {
  res.json(await Rubric.find().sort({ createdAt: -1 }).lean());
}
