import test from 'node:test';
import assert from 'node:assert/strict';
import type { HqObjective } from './apiData';
import { objectiveProgress } from './objectiveProgress';

const objective = { title:'Example', objective_type:'increase', tracking_mode:'manual', baseline_value:10, target_value:30, current_value:20 } as HqObjective;
test('calculates increasing and decreasing progress with bounded display',()=>{
  assert.equal(objectiveProgress(objective).value,50);
  assert.equal(objectiveProgress({...objective,objective_type:'decrease',baseline_value:30,target_value:10,current_value:20}).value,50);
  assert.equal(objectiveProgress({...objective,current_value:40}).value,100);
  assert.equal(objectiveProgress({...objective,target_value:10}).value,null);
  assert.equal(objectiveProgress({...objective,current_value:null}).value,null);
});
test('does not invent automatic, threshold or missing milestone progress',()=>{
  assert.equal(objectiveProgress({...objective,tracking_mode:'automatic'}).value,null);
  assert.equal(objectiveProgress({...objective,objective_type:'maintain',measurement_period:'monthly'}).value,null);
  assert.equal(objectiveProgress({...objective,objective_type:'milestones'}).value,null);
  assert.equal(objectiveProgress({...objective,tracking_mode:'milestones'},[{status:'completed'},{status:'pending'},{status:'cancelled'}]).value,50);
  assert.equal(objectiveProgress({...objective,tracking_mode:'milestones'},[]).value,null);
});
test('manual project uses entered percentage',()=>assert.equal(objectiveProgress({...objective,objective_type:'project',current_value:35}).value,35));
