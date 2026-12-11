import { test } from "node:test";
import assert from "node:assert/strict";
import { validateContact, isBot, mailtoHref } from "../../src/ui/contactValidation.ts";

test("requires a plausible email and a real message", () => {
  assert.deepEqual(Object.keys(validateContact({ email: "", message: "" })).sort(), ["email", "message"]);
  assert.ok(validateContact({ email: "nope@", message: "hello there friend" }).email);
  assert.ok(validateContact({ email: "a@b.co", message: "short" }).message);
  assert.deepEqual(validateContact({ email: "a@b.co", message: "hello there friend" }), {});
});

test("honeypot flags bots", () => {
  assert.equal(isBot({ email: "a@b.co", message: "x", website: "spam.example" }), true);
  assert.equal(isBot({ email: "a@b.co", message: "x" }), false);
});

test("mailto fallback encodes subject and body and includes the reply address", () => {
  const h = mailtoHref("to@x.org", { name: "Ada", email: "ada@y.org", subject: "Hi & bye", message: "Line 1\nLine 2" });
  assert.ok(h.startsWith("mailto:to@x.org?subject=Hi%20%26%20bye&body="));
  assert.ok(decodeURIComponent(h).includes("ada@y.org"));
});
