import test from 'node:test';
import assert from 'node:assert/strict';
import { handleHqApi } from './apiHandler';
import type { HqData, ListOptions } from './apiData';

const actor='00000000-0000-0000-0000-000000000001';
const id='00000000-0000-0000-0000-000000000002';
const base='http://localhost/api/admin/hq/';
const auth = async () => ({status:'ok' as const,userId:actor});
const payload = (fields: unknown) => JSON.stringify(fields);
function fixture() {
  const calls: unknown[][] = [];
  const data = {
    list: async (...args: unknown[]) => { calls.push(['list',...args]); const opts=args[1] as ListOptions; return {items:[{id}],page:opts.page,limit:opts.limit,hasMore:false}; },
    get: async (...args: unknown[]) => { calls.push(['get',...args]); return {id,revision:1}; },
    mutate: async (...args: unknown[]) => { calls.push(['mutate',...args]); return {id,revision:args[3] ? Number(args[3])+1 : 1}; },
    dependencies: async (...args: unknown[]) => { calls.push(['dependencies',...args]); return [id]; },
    setDependencies: async (...args: unknown[]) => { calls.push(['setDependencies',...args]); return {id,revision:2}; },
    departments: async () => [{id:'executive',name:'Executive',active:true}],
    owners: async (opts: ListOptions) => ({items:[],...opts,hasMore:false}),
    audit: async (...args: unknown[]) => { calls.push(['audit',...args]); return {items:[],page:1,limit:25,hasMore:false}; },
  } as unknown as HqData;
  const handle = (path: string, method='GET', value?: unknown, authorize=auth, headers: Record<string,string> = {}) => {
    const url=new URL(base+path); return handleHqApi(new Request(url,{method,headers:{...(value === undefined ? {} : {'content-type':'application/json'}),...headers},...(value === undefined ? {} : {body:payload(value)})}),url.pathname.slice('/api/admin/hq/'.length).split('/'),{authorize,data:()=>data});
  };
  return {handle,calls};
}
test('authorization runs before input parsing and data access',async()=>{
  const f=fixture();
  assert.equal((await f.handle('tasks','POST',{actor:id},async()=>({status:'signed-out'} as never))).status,401);
  assert.equal((await f.handle('tasks','GET',undefined,async()=>({status:'forbidden'} as never))).status,404);
  assert.equal(f.calls.length,0);
});
test('create, detail, update, archive, restore and revision use server actor',async()=>{
  const f=fixture();
  const fields={title:'Plan',department_id:'executive',priority:'high',status:'backlog'};
  assert.equal((await f.handle('tasks','POST',{fields})).status,201);
  assert.deepEqual(f.calls[0],['mutate',actor,'task',null,null,'create',fields]);
  assert.equal((await f.handle(`tasks/${id}`)).status,200);
  assert.equal((await f.handle(`tasks/${id}`,'PATCH',{revision:1,fields:{status:'completed'}})).status,200);
  assert.equal((await f.handle(`tasks/${id}`,'PATCH',{revision:2,action:'archive'})).status,200);
  assert.equal((await f.handle(`tasks/${id}`,'PATCH',{revision:3,action:'restore'})).status,200);
  assert.equal((await f.handle(`tasks/${id}`,'PATCH',{revision:0,fields:{title:'No'}})).status,400);
  assert.equal((await f.handle('tasks','POST',{fields,actor:id})).status,400);
});
test('objective and milestone validation and controlled links',async()=>{
  const f=fixture();
  assert.equal((await f.handle('objectives','POST',{fields:{title:'Growth',department_id:'growth',priority:'medium',status:'draft',objective_type:'increase',tracking_mode:'manual'}})).status,201);
  assert.equal((await f.handle('milestones','POST',{fields:{title:'Launch',objective_id:id,status:'pending'}})).status,201);
  assert.equal((await f.handle('milestones','POST',{fields:{title:'Launch',objective_id:'invalid',status:'pending'}})).status,400);
  assert.equal((await f.handle(`milestones/${id}`,'PATCH',{revision:1,action:'archive'})).status,400);
  assert.equal((await f.handle('tasks','POST',{fields:{title:'x',department_id:'growth',priority:'medium',status:'made_up'}})).status,400);
});
test('bounded pagination, validated filters and audit',async()=>{
  const f=fixture();
  assert.equal((await f.handle(`tasks?page=2&limit=10&status=to_do&owner=${id}&archived=all&search=golf`)).status,200);
  assert.deepEqual(f.calls[0],['list','task',{page:2,limit:10,status:'to_do',owner:id,archived:'all',search:'golf'}]);
  assert.equal((await f.handle('tasks?limit=101')).status,400);
  assert.equal((await f.handle('tasks?page=1&page=2')).status,400);
  assert.equal((await f.handle('objectives?milestone='+id)).status,400);
  assert.equal((await f.handle(`objectives/${id}/audit?page=2`)).status,200);
  assert.equal((await f.handle('departments')).status,200);
  assert.equal((await f.handle('owners?limit=2')).status,200);
});
test('dependencies, origin, error mapping and no-store',async()=>{
  const f=fixture();
  assert.equal((await f.handle(`tasks/${id}/dependencies`)).status,200);
  assert.equal((await f.handle(`tasks/${id}/dependencies`,'PUT',{revision:1,prerequisites:[]})).status,200);
  assert.equal((await f.handle(`tasks/${id}/dependencies`,'PUT',{revision:1,prerequisites:[id]})).status,400);
  assert.equal((await f.handle('tasks','POST',{fields:{}},auth,{origin:'https://other.example'})).status,400);
  const response=await handleHqApi(new Request(base+'tasks'),['tasks'],{authorize:auth,data:()=>({list:async()=>{throw {databaseError:{code:'40001',message:'secret'}};}} as unknown as HqData)});
  assert.equal(response.status,409); assert.equal(response.headers.get('cache-control'),'private, no-store'); assert.ok(!(await response.text()).includes('secret'));
  const stale=await handleHqApi(new Request(base+`tasks/${id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:payload({revision:1,fields:{title:'Changed'}})}),['tasks',id],{authorize:auth,data:()=>({mutate:async()=>{throw {databaseError:{code:'40001',message:'secret'}};}} as unknown as HqData)});
  assert.equal(stale.status,409);
  const invalidLink=await handleHqApi(new Request(base+'tasks',{method:'POST',headers:{'content-type':'application/json'},body:payload({fields:{title:'x',department_id:'executive',priority:'low',status:'backlog'}})}),['tasks'],{authorize:auth,data:()=>({mutate:async()=>{throw {databaseError:{code:'23503',message:'private'}};}} as unknown as HqData)});
  assert.equal(invalidLink.status,400); assert.ok(!(await invalidLink.text()).includes('private'));
});
