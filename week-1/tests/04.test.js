import assert from "node:assert/strict";
import test from "node:test";
import { fakeModel } from "langchain";
import { createApp } from "../04-university-helpdesk/app.js";
import { findUniversityInformation, getUniversityInformation } from "../04-university-helpdesk/tools.js";
import { ai, post, silent } from "./helpers.js";

test("04 lookup normalizes topics and reports unknown ones", () => {
  for (const topic of [" Library ", "library hours"]) assert.equal(findUniversityInformation(topic).topic, "library");
  assert.equal(findUniversityInformation("exam").topic, "examination");
  for (const topic of ["hostel wifi", "", "a"]) assert.equal(findUniversityInformation(topic).found, false);
});

test("04 tool validates its input", async () => {
  assert.match(await getUniversityInformation.invoke({ topic: "fees" }), /December 5/);
  await assert.rejects(getUniversityInformation.invoke({ topic: 5 }));
});

test("04 agent runs several tool calls, logs them, and hides them from the client", async () => {
  const logs = [];
  const call = (topic) => ({ name: "get_university_information", args: { topic } });
  const llm = fakeModel().respondWithTools([call("fees"), call("examination")]).respond(ai("Dec 5 and Dec 15"));
  const { body } = await post(createApp({ llm, log: (line) => logs.push(line) }), "/helpdesk/chat", { prompt: "dates?" });
  assert.deepEqual(body, { response: "Dec 5 and Dec 15" });
  assert.equal(logs.filter((line) => line.startsWith("[tool call]")).length, 2);
  const seen = JSON.stringify(llm.calls[1].messages);
  assert.match(seen, /December 5/);
  assert.match(seen, /December 15/);
  assert.doesNotMatch(JSON.stringify(llm.calls[0].messages), /December/); // policies are not in the prompt
});

test("04 recovers from a badly typed tool call", async () => {
  const llm = fakeModel().respondWithTools([{ name: "get_university_information", args: { topic: 5 } }]).respond(ai("ok"));
  assert.equal((await post(createApp({ llm, log: silent }), "/helpdesk/chat", { prompt: "x" })).status, 200);
});

test("04 returns 400 for a blank prompt and 502 for failures", async () => {
  const send = (llm, prompt) => post(createApp({ llm, log: silent }), "/helpdesk/chat", { prompt });
  assert.equal((await send(fakeModel(), " ")).status, 400);
  assert.equal((await send(fakeModel().alwaysThrow(new Error("down")), "x")).status, 502);
  assert.equal((await send(fakeModel().respond(ai("")), "x")).status, 502);
});
