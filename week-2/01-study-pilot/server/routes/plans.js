import { Router } from "express";
import { listPlans, getPlan, createPlan, updatePlan, deletePlan } from "../controllers/plans.js";
import { createPlanAiController } from "../controllers/ai.js";

export function plansRouter(deps) {
  const ai = createPlanAiController(deps);
  const router = Router();
  router.post("/preview", ai.preview);
  router.post("/confirm", ai.confirm);
  router.route("/").get(listPlans).post(createPlan);
  router.route("/:id").get(getPlan).patch(updatePlan).delete(deletePlan);
  return router;
}
