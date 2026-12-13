import mongoose from "mongoose";
import { requireEnv } from "./env.js";

// Fail fast instead of buffering queries for long when the database is unreachable.
mongoose.set("bufferTimeoutMS", 5000);

/** Connect the shared mongoose connection; each app passes its own database name. */
export async function connectDB(dbName) {
  await mongoose.connect(requireEnv("MONGO_URI"), { dbName, serverSelectionTimeoutMS: 8000 });
  console.log("MongoDB connected:", mongoose.connection.name);
}
