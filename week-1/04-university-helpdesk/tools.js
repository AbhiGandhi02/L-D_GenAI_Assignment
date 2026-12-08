import { tool } from "langchain";
import { z } from "zod";
import { universityInformation } from "./data.js";

export const topics = universityInformation.map((entry) => entry.topic);

/** Match exactly, then "library hours" -> library, then "exam" -> examination. */
export function findUniversityInformation(topic, data = universityInformation) {
  const query = topic.trim().toLowerCase();
  const match =
    data.find((entry) => entry.topic === query) ??
    data.find((entry) => query.split(/\W+/).includes(entry.topic)) ??
    (query.length >= 3 ? data.find((entry) => entry.topic.startsWith(query)) : undefined);

  return match
    ? { found: true, ...match }
    : { found: false, message: `No information is available about "${query}".`, availableTopics: data.map((e) => e.topic) };
}

export const getUniversityInformation = tool(
  ({ topic }) => JSON.stringify(findUniversityInformation(topic)),
  {
    name: "get_university_information",
    description:
      "Retrieve the official university policy or date for ONE topic. Call it once per topic when a question covers several.",
    schema: z.object({
      topic: z.string().describe(`The topic to look up. Known topics: ${topics.join(", ")}`),
    }),
  },
);
