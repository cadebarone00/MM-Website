import { test } from "node:test";
import assert from "node:assert/strict";
import { writerAllowed } from "./writerAuth.ts";

// Only the Claude scheduled task, holding CSUITE_WRITER_TOKEN, can read the fact sheet or post the write-up.

test("the right token is let in", () => assert.equal(writerAllowed("Bearer abc", "abc"), true));
test("a wrong token is refused", () => assert.equal(writerAllowed("Bearer abd", "abc"), false));
test("an empty token setting refuses everyone", () => assert.equal(writerAllowed("Bearer ", ""), false));
test("no header is refused", () => assert.equal(writerAllowed(null, "abc"), false));
test("an unset token refuses everyone", () => assert.equal(writerAllowed("Bearer undefined", undefined), false));
