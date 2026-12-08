import assert from "node:assert/strict";
import test from "node:test";
import { fakeModel } from "langchain";
import { createApp } from "../03-career-research/app.js";
import { keepRetrievedLinks } from "../shared/search.js";
import { ai, fakeSearch, post, silent } from "./helpers.js";

const profile = { targetRole: "Backend Developer", currentSkills: [], experienceLevel: "Fresher", location: "India" };
const found = { results: [{ url: "https://jobs.example/a", title: "t", content: "c" }] };
const searchCall = [{ name: "tavily_search", args: { query: "backend" } }];
const send = (llm, output, body = profile) =>
  post(createApp({ llm, searchTool: fakeSearch(output), log: silent }), "/career/analyze", body);

test("03 searches, then returns only final text with unretrieved links removed", async () => {
  const llm = fakeModel().respondWithTools(searchCall).respond(ai("See https://jobs.example/a and https://fake.example/x."));
  const { status, body } = await send(llm, found);
  assert.equal(status, 200);
  assert.equal(body.response, "See https://jobs.example/a and [unverified link removed].");
});

test("03 appends sources when the model cites none", async () => {
  const { body } = await send(fakeModel().respondWithTools(searchCall).respond(ai("Plan")), found);
  assert.match(body.response, /https:\/\/jobs\.example\/a/);
});

test("03 refuses to answer when search failed or never ran", async () => {
  const failed = await send(fakeModel().respondWithTools(searchCall).respond(ai("Made up")), { error: "down" });
  const skipped = await send(fakeModel().respond(ai("Made up")), found);
  for (const result of [failed, skipped]) {
    assert.equal(result.status, 502);
    assert.match(result.body.error, /Web search/);
  }
});

test("03 validates the profile", async () => {
  const llm = fakeModel();
  for (const change of [{ targetRole: undefined }, { currentSkills: "JS" }, { currentSkills: [1] }, { location: "" }, { weeksAvailable: 0 }]) {
    assert.equal((await send(llm, found, { ...profile, ...change })).status, 400);
  }
  assert.equal(llm.callCount, 0);
});

test("03 passes weeksAvailable (default 4) to the model", async () => {
  for (const [extra, weeks] of [[{}, 4], [{ weeksAvailable: 8 }, 8]]) {
    const llm = fakeModel().respondWithTools(searchCall).respond(ai("Plan"));
    await send(llm, found, { ...profile, ...extra });
    assert.match(JSON.stringify(llm.calls[0].messages), new RegExp(`${weeks}-week`));
  }
});

test("link filter handles Markdown and parentheses inside URLs", () => {
  const results = [{ url: "https://a.example/x_(y)" }, { url: "https://b.example/" }];
  const text = "[x](https://a.example/x_(y)), **https://b.example** (https://b.example/)";
  assert.deepEqual(keepRetrievedLinks(text, results), { text, citedCount: 3 });
});
