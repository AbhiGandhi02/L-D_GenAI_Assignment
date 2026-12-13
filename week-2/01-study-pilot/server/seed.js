// Seeds the synthetic React goal from the assignment: deadline four calendar days after today (UTC).
import mongoose from "mongoose";
import { connectDB } from "../../shared/db.js";
import StudyGoal from "./models/StudyGoal.js";
import { utcDay } from "./lib/schedule.js";

await connectDB("week2_studypilot");
const deadline = new Date(utcDay(new Date()) + 4 * 24 * 60 * 60 * 1000);
const goal = await StudyGoal.create({
  subject: "React",
  topics: ["Hooks", "Routing", "Redux"],
  deadline,
  hoursPerDay: 1.5,
  proficiency: "Beginner",
});
console.log("Seeded goal", goal.id, "deadline", deadline.toISOString().slice(0, 10));
await mongoose.disconnect();
