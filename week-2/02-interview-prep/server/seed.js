// Two synthetic profiles at different levels, to compare question difficulty.
import mongoose from "mongoose";
import { connectDB } from "../../shared/db.js";
import InterviewProfile from "./models/InterviewProfile.js";

await connectDB("week2_interview_prep");
const created = await InterviewProfile.create([
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["JavaScript", "React", "Browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Advanced", topics: ["JavaScript", "React", "Browser APIs"] },
]);
for (const p of created) console.log("Seeded profile", p.id, p.experienceLevel);
console.log("Profiles in database:", await InterviewProfile.countDocuments());
await mongoose.disconnect();
