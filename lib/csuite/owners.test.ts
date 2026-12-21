import { test } from "node:test";
import assert from "node:assert/strict";
import { isCsuiteOwner, parseOwnerEmails } from "./owners.ts";

// Only Cade and Cam see the C-suite queue, Financials and pings (design section 12). Their emails come from CSUITE_OWNER_EMAILS.

test("owner emails are trimmed, lowercased and empty entries dropped", () => {
  assert.deepEqual(parseOwnerEmails(" Cadebarone00@gmail.com, ,camlatto@HOTMAIL.com "), ["cadebarone00@gmail.com", "camlatto@hotmail.com"]);
  assert.deepEqual(parseOwnerEmails(undefined), []);
});

test("an owner matches no matter the capital letters; anyone else does not", () => {
  const owners = parseOwnerEmails("cadebarone00@gmail.com,camlatto@hotmail.com");
  assert.equal(isCsuiteOwner("CamLatto@hotmail.com", owners), true);
  assert.equal(isCsuiteOwner("someone@else.com", owners), false);
  assert.equal(isCsuiteOwner(null, owners), false);
  assert.equal(isCsuiteOwner("x@y.com", []), false);
});
