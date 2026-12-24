/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import { socialOrder } from "./roundSocialOrder.ts";

test("a tap's reply only lands if no newer tap came after it", () => {
  const o = socialOrder();
  const like = o.tap();
  const unlike = o.tap();
  assert.equal(o.replyFresh(like), false);
  o.done();
  assert.equal(o.replyFresh(unlike), true);
  o.done();
});

test("a refresh is ignored while a tap is in flight, or if a tap started after it", () => {
  const o = socialOrder();
  const load = o.loadStart();
  const tap = o.tap();
  assert.equal(o.loadFresh(load), false);
  o.done();
  void tap;
  const load2 = o.loadStart();
  assert.equal(o.loadFresh(load2), true);
});
