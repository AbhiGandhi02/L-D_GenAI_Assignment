import assert from "node:assert/strict";
import test from "node:test";
import { addChat, addReply, addUserMessage, emptyState, markFailed, removeChat, selectChat, NEW_TITLE } from "../02-multi-chat-ui/src/chatState.js";

test("each new chat gets its own ID, an empty transcript and becomes active", () => {
  let s = addChat(emptyState(), "A");
  s = addUserMessage(s, "A", "k1", "Explain closures please");
  s = addChat(s, "B");
  assert.equal(s.activeId, "B");
  assert.deepEqual(s.order, ["B", "A"]);
  assert.deepEqual(s.chats.B.messages, []);
  assert.equal(s.chats.B.title, NEW_TITLE);
  assert.equal(s.chats.A.title, "Explain closures please");
});

test("switching restores the selected transcript; unknown IDs are ignored", () => {
  let s = addChat(addChat(emptyState(), "A"), "B");
  s = addUserMessage(s, "A", "k1", "hello A");
  s = selectChat(s, "A");
  assert.equal(s.chats[s.activeId].messages[0].text, "hello A");
  assert.equal(selectChat(s, "nope"), s);
});

test("a reply lands in the originating chat even if another chat is now active", () => {
  let s = addChat(emptyState(), "A");
  s = addUserMessage(s, "A", "k1", "question in A");
  s = addChat(s, "B"); // user moved on while A's request was in flight
  s = addReply(s, "A", "k1", "answer for A");
  assert.equal(s.activeId, "B");
  assert.deepEqual(s.chats.B.messages, []);
  assert.deepEqual(s.chats.A.messages.map((m) => [m.role, m.text, m.status]), [["user", "question in A", "sent"], ["assistant", "answer for A", "sent"]]);
});

test("a failed request never becomes an assistant message", () => {
  let s = addUserMessage(addChat(emptyState(), "A"), "A", "k1", "q");
  s = markFailed(s, "A", "k1", "The AI service failed. Please try again.");
  assert.deepEqual(s.chats.A.messages.map((m) => [m.role, m.status]), [["user", "failed"]]);
  assert.match(s.chats.A.error, /AI service failed/);
});

test("updates are immutable", () => {
  const before = addChat(emptyState(), "A");
  const after = addUserMessage(before, "A", "k1", "x");
  assert.equal(before.chats.A.messages.length, 0);
  assert.notEqual(before.chats, after.chats);
});

test("bonus: removing chats selects another, or creates a fresh one when none remain", () => {
  let s = addChat(addChat(emptyState(), "A"), "B");
  s = removeChat(s, "B", "C");
  assert.equal(s.activeId, "A");
  s = removeChat(s, "A", "C");
  assert.deepEqual(s.order, ["C"]);
  assert.equal(s.activeId, "C");
});

import { mergeServerChats, setLoadedMessages } from "../03-persistent-memory/client/src/chatState.js";

test("03 bonus: saved chats merge after local ones and load their stored transcript", () => {
  let s = addChat(emptyState(), "local");
  s = mergeServerChats(s, [{ id: "saved", title: "Closures", updatedAt: "2026-12-13T00:00:00Z" }, { id: "local", title: "dup" }]);
  assert.deepEqual(s.order, ["local", "saved"]);
  assert.equal(s.chats.saved.loaded, false);
  s = setLoadedMessages(s, "saved", [{ role: "user", content: "q" }, { role: "assistant", content: "a" }]);
  assert.deepEqual(s.chats.saved.messages.map((m) => [m.role, m.text]), [["user", "q"], ["assistant", "a"]]);
  assert.equal(s.chats.saved.loaded, true);
});
