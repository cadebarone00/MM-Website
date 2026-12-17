import { InputError, exactKeys, parseFields, parsePage, parseStatus, queryKeys, record, revision, uuid, type Kind } from './apiValidation';
import type { HqData, ListOptions } from './apiData';

type AdminCheck = { status: 'signed-out' } | { status: 'forbidden' } | { status: 'ok'; userId: string };
type Dependencies = { authorize: () => Promise<AdminCheck>; data: () => HqData };
const kinds: Record<string, Kind> = { objectives:'objective', milestones:'milestone', tasks:'task' };
function response(body: unknown, status = 200) { return Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}); }
async function body(request: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) throw new InputError('Content-Type must be application/json.');
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) throw new InputError('Invalid request origin.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length)>16384)) throw new InputError('Request too large.');
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  if (reader) {
    try { for (;;) { const part = await reader.read(); if (part.done) break; size += part.value.byteLength; if (size > 16384) { await reader.cancel(); throw new InputError('Request too large.'); } chunks.push(part.value); } }
    finally { reader.releaseLock(); }
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.byteLength; }
  let text: string;
  try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch { throw new InputError('Invalid JSON encoding.'); }
  try { return record(JSON.parse(text)); } catch (error) { if (error instanceof InputError) throw error; throw new InputError('Invalid JSON.'); }
}
function databaseStatus(error: unknown): number {
  const code = typeof error === 'object' && error !== null && 'databaseError' in error ? (error as {databaseError:{code?:string}}).databaseError?.code : undefined;
  if (code === '40001' || code === '40P01') return 409;
  if (code === 'P0002') return 404;
  if (code === '42501') return 403;
  if (code && (code.startsWith('22') || code.startsWith('23'))) return 400;
  return 500;
}
function listOptions(kind: Kind, query: URLSearchParams): ListOptions {
  const keys = kind === 'milestone' ? ['page','limit','status','objective','search'] : ['page','limit','status','department','owner','objective','milestone','archived','search'];
  queryKeys(query, keys);
  if (kind === 'objective' && (query.has('objective') || query.has('milestone'))) throw new InputError('Invalid filter.');
  const result: ListOptions = parsePage(query);
  const status = query.get('status'); if (status !== null) result.status = parseStatus(kind,status);
  const department = query.get('department'); if (department !== null) { if (!/^[a-z][a-z0-9_]{1,39}$/.test(department)) throw new InputError('Invalid department.'); result.department = department; }
  for (const key of ['owner','objective','milestone'] as const) { const value = query.get(key); if (value !== null) result[key] = uuid(value); }
  const archived = query.get('archived'); if (archived !== null) { if (!['active','archived','all'].includes(archived)) throw new InputError('Invalid archive filter.'); result.archived = archived as ListOptions['archived']; }
  const search = query.get('search'); if (search !== null) { if (!search.trim() || search.length > 100 || /[\x00-\x1f\x7f]/.test(search)) throw new InputError('Invalid search.'); result.search = search.trim(); }
  return result;
}
export async function handleHqApi(request: Request, segments: string[], dependencies: Dependencies): Promise<Response> {
  try {
    const auth = await dependencies.authorize();
    if (auth.status === 'signed-out') return response({error:'Sign in required.'},401);
    if (auth.status === 'forbidden') return response({error:'Not found.'},404);
    const query = new URL(request.url).searchParams;
    const [resource, id, sub] = segments;
    if (segments.length === 1 && request.method === 'GET' && resource === 'departments') { queryKeys(query,[]); return response({items:await dependencies.data().departments()}); }
    if (segments.length === 1 && request.method === 'GET' && resource === 'owners') { queryKeys(query,['page','limit']); return response(await dependencies.data().owners(parsePage(query))); }
    const kind = kinds[resource];
    if (!kind || segments.length > 3) return response({error:'Not found.'},404);
    if (segments.length === 1 && request.method === 'GET') return response(await dependencies.data().list(kind,listOptions(kind,query)));
    if (segments.length === 1 && request.method === 'POST') { queryKeys(query,[]); const input=await body(request); exactKeys(input,['fields']); const fields=parseFields(kind,input.fields,true); return response(await dependencies.data().mutate(auth.userId,kind,null,null,'create',fields),201); }
    if (!id) return response({error:'Not found.'},404);
    const recordId = uuid(id);
    if (segments.length === 2 && request.method === 'GET') { queryKeys(query,[]); const item=await dependencies.data().get(kind,recordId); return item ? response(item) : response({error:'Not found.'},404); }
    if (segments.length === 2 && request.method === 'PATCH') { queryKeys(query,[]); const input=await body(request); exactKeys(input,['revision','fields','action']); const rev=revision(input.revision); const action=input.action ?? 'update'; if (action !== 'update' && action !== 'archive' && action !== 'restore') throw new InputError('Invalid action.'); if (kind === 'milestone' && action !== 'update') throw new InputError('Invalid action.'); const fields=action === 'update' ? parseFields(kind,input.fields,false) : (exactKeys(record(input.fields ?? {}),[]),{}); return response(await dependencies.data().mutate(auth.userId,kind,recordId,rev,action,fields)); }
    if (segments.length === 3 && sub === 'audit' && request.method === 'GET') { queryKeys(query,['page','limit']); return response(await dependencies.data().audit(kind,recordId,parsePage(query))); }
    if (segments.length === 3 && kind === 'task' && sub === 'dependencies') {
      queryKeys(query,[]);
      if (request.method === 'GET') { const data=dependencies.data(); if (!await data.get(kind,recordId)) return response({error:'Not found.'},404); return response({items:await data.dependencies(recordId)}); }
      if (request.method === 'PUT') { const input=await body(request); exactKeys(input,['revision','prerequisites']); const rev=revision(input.revision); if (!Array.isArray(input.prerequisites) || input.prerequisites.length > 100) throw new InputError('Invalid prerequisites.'); const ids=input.prerequisites.map(uuid); if (new Set(ids.map(x=>x.toLowerCase())).size !== ids.length || ids.some(x=>x.toLowerCase()===recordId.toLowerCase())) throw new InputError('Invalid prerequisites.'); return response(await dependencies.data().setDependencies(auth.userId,recordId,rev,ids)); }
    }
    return response({error:'Not found.'},404);
  } catch (error) {
    if (error instanceof InputError) return response({error:error.message},400);
    const status=databaseStatus(error);
    return response({error:status === 409 ? 'Conflict. Refresh and retry.' : status === 404 ? 'Not found.' : status === 403 ? 'Access denied.' : status === 400 ? 'Invalid operation.' : 'Service unavailable.'},status);
  }
}
