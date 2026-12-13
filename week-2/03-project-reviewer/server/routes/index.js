import { Router } from "express";
import { createRubric, listRubrics } from "../controllers/rubrics.js";
import { createSubmission, listSubmissions, listReviews, createReviewGenerator } from "../controllers/submissions.js";
import { approveReview } from "../controllers/reviews.js";

export function apiRoutes(deps) {
  const router = Router();
  router.route("/rubrics").get(listRubrics).post(createRubric);
  router.route("/submissions").get(listSubmissions).post(createSubmission);
  router.route("/submissions/:id/reviews").get(listReviews).post(createReviewGenerator(deps));
  router.patch("/reviews/:id/approve", approveReview);
  return router;
}
