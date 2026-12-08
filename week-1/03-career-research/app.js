import { z } from "zod";
import { createAgentRunner } from "../shared/agent.js";
import { UpstreamError, createTextApp, requiredText } from "../shared/http.js";
import { getSearchResults, keepRetrievedLinks, listSources } from "../shared/search.js";
import { SYSTEM_PROMPT, buildPrompt } from "./prompt.js";

const schema = z.object({
  targetRole: requiredText(200),
  currentSkills: z.array(requiredText(100)).max(100), // an empty array means a beginner
  experienceLevel: requiredText(100),
  location: requiredText(200),
  weeksAvailable: z.int().min(1).max(26).default(4), // bonus
});

export function createApp({ llm, searchTool, log }) {
  const run = createAgentRunner({ model: llm, tools: [searchTool], systemPrompt: SYSTEM_PROMPT, log });

  return createTextApp({
    path: "/career/analyze",
    schema,
    handler: async (profile) => {
      const answer = await run(buildPrompt(profile));
      if (!answer.text) return "";

      // Prompts cannot guarantee a search happened, so check the execution trace.
      const results = getSearchResults(answer.toolMessages, searchTool.name);
      if (!results.length) {
        throw new UpstreamError("Web search returned no evidence, so current market requirements could not be researched.");
      }

      const { text, citedCount } = keepRetrievedLinks(answer.text, results);
      return citedCount ? text : `${text}\n\nPages retrieved during research:\n${listSources(results)}`;
    },
  });
}
