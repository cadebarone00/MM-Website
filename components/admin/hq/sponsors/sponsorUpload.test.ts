import assert from "node:assert/strict";
import test from "node:test";
import { sizedSvg, svgShape } from "./sponsorUpload";

test("an SVG's shape comes from its width and height, else its viewBox", () => {
  assert.deepEqual(svgShape('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300">'), { w: 1200, h: 300 });
  assert.deepEqual(svgShape("<svg width='64px' height='32px' viewBox='0 0 10 10'>"), { w: 64, h: 32 });
  assert.deepEqual(svgShape('<svg viewBox="0 0 560 520" xmlns="http://www.w3.org/2000/svg">'), { w: 560, h: 520 });
  assert.deepEqual(svgShape('<svg width="100%" height="100%" viewBox="-5,-5,40,20">'), { w: 40, h: 20 });
  assert.deepEqual(svgShape('<svg stroke-width="2" width="200" height="100">'), { w: 200, h: 100 }, "stroke-width is not the width");
});

test("an SVG that says neither has no shape", () => {
  for (const text of ['<svg xmlns="http://www.w3.org/2000/svg">', '<svg viewBox="0 0 0 10">', "not an svg", ""]) assert.equal(svgShape(text), null, text);
  assert.equal(sizedSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>', 2048), null);
});

test("an SVG is redrawn 2048 px on its long side, keeping its shape and gaining a viewBox when it has none", () => {
  const wide = sizedSvg('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300"><rect width="1200" height="300"/></svg>', 2048)!;
  assert.deepEqual([wide.w, wide.h], [2048, 512]);
  assert.equal(wide.text, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="2048" height="512"><rect width="1200" height="300"/></svg>');
  const tall = sizedSvg("<svg viewBox='0 0 100 400' width='50%' height='50%'/>", 2048)!;
  assert.deepEqual([tall.w, tall.h], [512, 2048]);
  assert.equal(tall.text, "<svg viewBox='0 0 100 400' width=\"512\" height=\"2048\"/>");
});
