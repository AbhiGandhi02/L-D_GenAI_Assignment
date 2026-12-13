import { z } from "zod";
import InterviewProfile, { LEVELS } from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import PracticeSet from "../models/PracticeSet.js";
import { HttpError, idParam, parse, text } from "../../../shared/http.js";

const profileSchema = z.object({
  role: text(100),
  experienceLevel: z.enum(LEVELS),
  topics: z.array(text(60)).min(1, "add at least one topic").max(15),
});

/** Shared by every controller: the saved profile is the only source of role/level/topics. */
export async function findProfile(id) {
  const profile = await InterviewProfile.findById(id).lean();
  if (!profile) throw new HttpError(404, "Interview profile not found");
  return profile;
}

export async function createProfile(req, res) {
  const input = parse(profileSchema, req.body);
  input.topics = [...new Set(input.topics)];
  res.status(201).json(await InterviewProfile.create(input));
}

export async function listProfiles(_req, res) {
  res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean());
}

export async function listReviews(req, res) {
  const profile = await findProfile(idParam(req));
  res.json(await AnswerReview.find({ profileId: profile._id }).sort({ createdAt: -1, _id: -1 }).lean());
}

export async function listPracticeSets(req, res) {
  const profile = await findProfile(idParam(req));
  res.json(await PracticeSet.find({ profileId: profile._id }).sort({ createdAt: -1, _id: -1 }).lean());
}
