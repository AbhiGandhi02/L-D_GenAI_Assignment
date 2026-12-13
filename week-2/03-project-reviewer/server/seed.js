import mongoose from "mongoose";
import { connectDB } from "../../shared/db.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";
import { mockRubric, completeSubmission, summaryOnlySubmission, injectionSubmission } from "./fixtures.js";

await connectDB("week2_project_reviewer");
const rubric = await Rubric.create(mockRubric);
const subs = await Submission.create([completeSubmission, summaryOnlySubmission, injectionSubmission].map((s) => ({ ...s, rubricId: rubric._id })));
console.log("Seeded rubric", rubric.id, "and submissions", subs.map((s) => s.id).join(", "));
await mongoose.disconnect();
