import { Router } from "express";
import { createProfile, listProfiles, listReviews, listPracticeSets } from "../controllers/profiles.js";
import { createPracticeController } from "../controllers/practice.js";

export function profileRoutes() {
  const router = Router();
  router.route("/").get(listProfiles).post(createProfile);
  router.get("/:id/reviews", listReviews);
  router.get("/:id/practice-sets", listPracticeSets);
  return router;
}

export function practiceRoutes(deps) {
  const practice = createPracticeController(deps);
  const router = Router();
  router.post("/generate", practice.generate);
  router.post("/review", practice.review);
  return router;
}
