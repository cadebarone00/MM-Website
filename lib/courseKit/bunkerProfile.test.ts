import {test} from "node:test";
import assert from "node:assert/strict";
import {bunkerProfile} from "./bunkerProfile";

test("bunker profile raises an inner lip, lowers sand, and respects island edges at different scales",()=>{
  for(const size of [1,12,150]){
    const ring=[{x:0,z:0},{x:size,z:0},{x:size,z:size},{x:0,z:size},{x:0,z:0}],sample=bunkerProfile([ring]);
    const shoulder=Math.min(1.25,size*.12);
    assert.ok(sample({x:shoulder*.25,z:size/2}).height>.085);
    assert.ok(sample({x:size/2,z:size/2}).height<0);
    assert.equal(sample({x:size/2,z:0}).distance,0);
    assert.equal(sample({x:size/2,z:size/2}).sand,1);
  }
  const sample=bunkerProfile([[{x:0,z:0},{x:20,z:0},{x:20,z:20},{x:0,z:20}],[{x:8,z:8},{x:12,z:8},{x:12,z:12},{x:8,z:12}]]);
  assert.equal(sample({x:10,z:8}).distance,0);
  assert.ok(Number.isFinite(sample({x:7,z:10}).height));
});
