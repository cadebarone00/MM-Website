"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { HqAudit, HqDepartment, HqMilestone, HqObjective, HqOwner, Page } from '@/lib/hq/apiData';
import { objectiveProgress } from '@/lib/hq/objectiveProgress';
import { Badge, EmptyState, HqLoading, PageHeader, Panel } from './HqUi';
import s from './hq.module.css';

const root = '/api/admin/hq';
const statuses = ['draft','not_started','in_progress','on_hold','completed','cancelled'];
const priorities = ['urgent','high','medium','low'];
const healths = ['not_assessed','on_track','at_risk','behind_schedule'];
const types = ['increase','decrease','maintain','project','milestones'];
const label = (value: string) => value.replaceAll('_',' ').replace(/^./, c => c.toUpperCase());
const ownerName = (owner: HqOwner) => owner.display_name || owner.username || 'Administrator';
class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${root}${path}`, { cache:'no-store', ...init });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, typeof result.error === 'string' ? result.error : 'Request failed.');
  return result as T;
}
async function allPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; page <= 100; page++) {
    const batch = await api<Page<T>>(`${path}${path.includes('?') ? '&' : '?'}limit=100&page=${page}`);
    items.push(...batch.items);
    if (!batch.hasMore) return items;
  }
  throw new Error('Too many records to load safely.');
}
function errorText(error: unknown) { return error instanceof ApiError && error.status === 409 ? 'This objective changed since you opened it. Reload the latest version before saving.' : error instanceof ApiError && error.status === 400 ? 'The objective could not be saved. Check its fields, owner and archive status.' : error instanceof ApiError && error.status === 401 ? 'Your session has expired. Sign in again.' : error instanceof ApiError && error.status === 403 ? 'You do not have access to this operation.' : error instanceof ApiError && error.status === 404 ? 'The objective or your access is no longer available.' : 'Could not load or save HQ data. The database may be unavailable; try again.'; }
function Progress({ item, milestones }: { item: HqObjective; milestones?: HqMilestone[] }) {
  const progress = objectiveProgress(item, milestones);
  return <div><span>{progress.value === null ? 'Unavailable' : `${progress.value}%`}</span><p className={s.formNote}>{progress.explanation}</p>{progress.value !== null && <div className={s.progress} role="progressbar" aria-label={`${item.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.value}><span style={{width:`${progress.value}%`}} /></div>}</div>;
}

export function HqObjectives() {
  const [rows,setRows]=useState<Page<HqObjective> | null>(null);
  const [departments,setDepartments]=useState<HqDepartment[]>([]);
  const [owners,setOwners]=useState<HqOwner[]>([]);
  const [query,setQuery]=useState(''); const [search,setSearch]=useState('');
  const [status,setStatus]=useState(''); const [department,setDepartment]=useState(''); const [owner,setOwner]=useState(''); const [archive,setArchive]=useState('active'); const [page,setPage]=useState(1);
  const [listError,setListError]=useState(''); const [listLoading,setListLoading]=useState(true); const [refresh,setRefresh]=useState(0);
  const [selected,setSelected]=useState<HqObjective | null>(null); const [milestones,setMilestones]=useState<HqMilestone[] | undefined>(); const [milestoneError,setMilestoneError]=useState('');
  const [audit,setAudit]=useState<Page<HqAudit> | null>(null); const [auditPage,setAuditPage]=useState(1); const [detailError,setDetailError]=useState(''); const [busy,setBusy]=useState(false); const [edit,setEdit]=useState(false); const [formError,setFormError]=useState(''); const [conflict,setConflict]=useState(false);
  const drawer=useRef<HTMLDialogElement>(null);
  const loadList=useCallback(async (signal?: AbortSignal) => {
    const params=new URLSearchParams({page:String(page),limit:'20',archived:archive});
    if (search) params.set('search',search); if (status) params.set('status',status); if (department) params.set('department',department); if (owner) params.set('owner',owner);
    setListLoading(true); setListError('');
    try { const [data,dept,people]=await Promise.all([api<Page<HqObjective>>(`/objectives?${params}`,{signal}),api<{items:HqDepartment[]}>('/departments',{signal}),allPages<HqOwner>('/owners')]); if (!signal?.aborted) { setRows(data); setDepartments(dept.items); setOwners(people); } }
    catch (error) { if (!signal?.aborted) { setRows(null); setListError(errorText(error)); } }
    finally { if (!signal?.aborted) setListLoading(false); }
  },[page,archive,search,status,department,owner]);
  useEffect(()=>{const controller=new AbortController(); void Promise.resolve().then(()=>{if (!controller.signal.aborted) return loadList(controller.signal);}); return ()=>controller.abort();},[loadList,refresh]);
  const loadDetails=useCallback(async (id: string, historyPage=1) => {
    setBusy(true); setDetailError(''); setMilestoneError(''); setMilestones(undefined);
    try {
      const [item,history]=await Promise.all([api<HqObjective>(`/objectives/${id}`),api<Page<HqAudit>>(`/objectives/${id}/audit?page=${historyPage}&limit=20`)]);
      setSelected(item); setAudit(history); setAuditPage(historyPage);
      if (item.tracking_mode === 'milestones' || item.objective_type === 'milestones') {
        try { setMilestones(await allPages<HqMilestone>(`/milestones?objective=${encodeURIComponent(id)}`)); } catch { setMilestoneError('Milestones could not be loaded. Progress is unavailable.'); }
      }
    } catch (error) { setDetailError(errorText(error)); }
    finally { setBusy(false); }
  },[]);
  const open = (item: HqObjective | null, editing: boolean) => { setSelected(item); setAudit(null); setMilestones(undefined); setDetailError(''); setFormError(''); setConflict(false); setEdit(editing); drawer.current?.showModal(); if(item && !editing) void loadDetails(item.id); };
  const changeFilter = (setter: (value:string)=>void, value:string) => { setter(value); setPage(1); };
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError(''); setConflict(false);
    const form=new FormData(event.currentTarget); const get=(key:string)=>String(form.get(key) ?? '').trim();
    const objectiveType=get('objective_type'), tracking=get('tracking_mode');
    const numeric=(key:string) => { const value=get(key); return value === '' ? null : Number(value); };
    const current=tracking === 'automatic' || tracking === 'milestones' || objectiveType === 'milestones' ? null : numeric('current_value');
    const fields={title:get('title'),description:get('description'),department_id:get('department_id'),owner_id:get('owner_id') || null,priority:get('priority'),status:get('status'),health:get('health'),objective_type:objectiveType,tracking_mode:tracking,baseline_value:numeric('baseline_value'),target_value:numeric('target_value'),current_value:current,metric_definition:get('metric_definition'),measurement_unit:get('measurement_unit'),measurement_period:get('measurement_period') || null,metric_source_key:tracking === 'automatic' ? get('metric_source_key') : null,metric_source_version:tracking === 'automatic' ? 1 : null,starts_on:get('starts_on') || null,due_on:get('due_on') || null};
    if (objectiveType === 'maintain' && !fields.measurement_period) { setFormError('Enter the measurement period for a threshold objective.'); return; }
    if ([fields.baseline_value,fields.target_value,fields.current_value].some(value=>value !== null && (!Number.isFinite(value) || Math.abs(value)>1e15))) { setFormError('Enter valid numeric values.'); return; }
    if (fields.starts_on && fields.due_on && fields.due_on < fields.starts_on) { setFormError('The deadline must be on or after the start date.'); return; }
    setBusy(true);
    try { const item=await api<HqObjective>(selected ? `/objectives/${selected.id}` : '/objectives',{method:selected ? 'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(selected ? {revision:selected.revision,fields} : {fields})}); setEdit(false); setSelected(item); setRefresh(x=>x+1); await loadDetails(item.id); }
    catch(error) { setFormError(errorText(error)); setConflict(error instanceof ApiError && error.status === 409); }
    finally { setBusy(false); }
  }
  async function archiveAction() {
    if (!selected) return;
    setBusy(true); setDetailError(''); setConflict(false);
    try { const item=await api<HqObjective>(`/objectives/${selected.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:selected.revision,action:selected.archived_at ? 'restore':'archive'})}); setSelected(item); setRefresh(x=>x+1); await loadDetails(item.id); }
    catch(error) { setDetailError(errorText(error)); setConflict(error instanceof ApiError && error.status === 409); }
    finally { setBusy(false); }
  }
  return <>
    <PageHeader title="Objectives" eyebrow="Operations" description="Set clear priorities, owners and measurable outcomes." actions={<button className={`${s.button} ${s.primary}`} onClick={()=>open(null,true)} disabled={listLoading || !!listError}><Plus size={14}/> New objective</button>} />
    {listError ? <Panel title="Objectives unavailable"><div className={s.panelBody} role="alert"><p>{listError}</p><button className={s.button} onClick={()=>setRefresh(x=>x+1)}>Try again</button></div></Panel> : listLoading && !rows ? <HqLoading/> : <Panel title="Business objectives" subtitle="Saved objectives and their current status">
      <form className={s.filters} onSubmit={event=>{event.preventDefault();changeFilter(setSearch,query.trim());}}><Search size={14}/><input className={s.filterInput} aria-label="Search objectives" placeholder="Search objectives" value={query} maxLength={100} onChange={event=>setQuery(event.target.value)}/><button className={s.button}>Search</button>
        <select className={s.select} aria-label="Filter by status" value={status} onChange={event=>changeFilter(setStatus,event.target.value)}><option value="">All statuses</option>{statuses.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
        <select className={s.select} aria-label="Filter by department" value={department} onChange={event=>changeFilter(setDepartment,event.target.value)}><option value="">All departments</option>{departments.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select>
        <select className={s.select} aria-label="Filter by owner" value={owner} onChange={event=>changeFilter(setOwner,event.target.value)}><option value="">All owners</option>{owners.map(v=><option key={v.id} value={v.id}>{ownerName(v)}</option>)}</select>
        <select className={s.select} aria-label="Archive filter" value={archive} onChange={event=>changeFilter(setArchive,event.target.value)}><option value="active">Active records</option><option value="archived">Archived</option><option value="all">All records</option></select>
      </form>
      {listLoading ? <div className={s.panelBody} role="status">Loading objectives…</div> : !rows?.items.length ? <EmptyState title="No objectives found" description="Create an objective or adjust your filters."/> : <div className={s.tableWrap}><table className={s.table}><thead><tr><th>Objective</th><th>Department</th><th>Owner</th><th>Status</th><th>Health</th><th>Deadline</th><th>Progress</th></tr></thead><tbody>{rows.items.map(item=><tr key={item.id}><td><button onClick={()=>open(item,false)}>{item.title}</button>{item.archived_at && <small>Archived</small>}</td><td>{departments.find(d=>d.id===item.department_id)?.name ?? item.department_id}</td><td>{item.owner_id ? owners.find(o=>o.id===item.owner_id) ? ownerName(owners.find(o=>o.id===item.owner_id)!) : 'Reassignment needed' : 'Unassigned'}</td><td><Badge>{label(item.status)}</Badge></td><td>{label(item.health)}</td><td>{item.due_on ?? '—'}</td><td><Progress item={item}/></td></tr>)}</tbody></table></div>}
      <div className={s.panelFooter}><button className={s.button} disabled={page===1 || listLoading} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page}</span><button className={s.button} disabled={!rows?.hasMore || listLoading} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    </Panel>}
    <dialog ref={drawer} className={`${s.modal} ${s.drawer}`} aria-label={edit ? 'Objective form' : 'Objective details'} onClose={()=>{setEdit(false);setSelected(null);}}>
      <div className={s.modalHeader}><div><p className={s.eyebrow}>Objectives</p><h2>{edit ? selected ? 'Edit objective' : 'New objective' : selected?.title ?? 'Objective details'}</h2></div><button className={s.iconButton} aria-label="Close details" onClick={()=>drawer.current?.close()}><X size={16}/></button></div>
      {edit ? <ObjectiveForm key={selected?.id ?? 'new'} item={selected} departments={departments} owners={owners} busy={busy} error={formError} conflict={conflict} onSubmit={save} onCancel={()=>{if(selected) setEdit(false); else drawer.current?.close();}} onReload={()=>{if(selected){setEdit(false);setConflict(false);void loadDetails(selected.id);}}}/> : <div className={s.form}>
        {detailError && <div role="alert">{detailError} {conflict && selected && <button className={s.button} onClick={()=>{setConflict(false);void loadDetails(selected.id);}}>Reload latest</button>}</div>}
        {busy && <p role="status">Loading objective…</p>}
        {selected && <><div className={s.headerActions}><Badge>{label(selected.status)}</Badge><Badge>{label(selected.health)}</Badge>{selected.archived_at && <Badge>Archived</Badge>}</div><p>{selected.description || 'No description.'}</p>
          <div><strong>Progress</strong><Progress item={selected} milestones={milestones}/>{milestoneError && <p role="alert">{milestoneError}</p>}</div>
          <p className={s.formNote}>Department: {departments.find(d=>d.id===selected.department_id)?.name ?? selected.department_id} · Owner: {selected.owner_id ? owners.find(o=>o.id===selected.owner_id) ? ownerName(owners.find(o=>o.id===selected.owner_id)!) : 'Reassignment needed' : 'Unassigned'}<br/>{label(selected.tracking_mode)} tracking · {label(selected.objective_type)} · {label(selected.priority)} priority<br/>Start: {selected.starts_on ?? 'Not set'} · Deadline: {selected.due_on ?? 'Not set'}<br/>Baseline: {selected.baseline_value ?? 'Unavailable'} · Target: {selected.target_value ?? 'Unavailable'} · Current: {selected.tracking_mode === 'automatic' ? 'Unavailable' : selected.current_value ?? 'Unavailable'} {selected.measurement_unit}<br/>Definition: {selected.metric_definition || 'Not set'} · Period: {selected.measurement_period || 'Not set'}</p>
          {selected.tracking_mode === 'automatic' && <p className={s.formNote}>Reserved source: {selected.metric_source_key ? label(selected.metric_source_key) : 'Unavailable'} · Version {selected.metric_source_version ?? 'unavailable'}. No automatic measurements are connected.</p>}
          <div className={s.headerActions}><button className={s.button} disabled={busy || !!selected.archived_at} onClick={()=>{setFormError('');setConflict(false);setEdit(true);}}>Edit</button><button className={s.button} disabled={busy || (!selected.archived_at && !['completed','cancelled'].includes(selected.status))} onClick={()=>void archiveAction()}>{selected.archived_at ? 'Restore' : 'Archive'}</button></div>
          <div><h3>Audit history</h3>{audit ? audit.items.length ? <div className={s.rows}>{audit.items.map(entry=><div className={s.row} key={entry.id}><div className={s.rowText}><strong>{label(entry.action)}</strong><p>{new Date(entry.occurred_at).toLocaleString()} · {entry.actor_id ? owners.find(o=>o.id===entry.actor_id) ? ownerName(owners.find(o=>o.id===entry.actor_id)!) : 'Former administrator' : 'Administrator unavailable'}{entry.changed_fields.length ? ` · ${entry.changed_fields.map(label).join(', ')}` : ''}</p></div></div>)}</div> : <p className={s.formNote}>No audit history available.</p> : <p className={s.formNote}>Loading history…</p>}<div className={s.headerActions}><button className={s.button} disabled={busy || auditPage===1} onClick={()=>void loadDetails(selected.id,auditPage-1)}>Previous</button><span>Page {auditPage}</span><button className={s.button} disabled={busy || !audit?.hasMore} onClick={()=>void loadDetails(selected.id,auditPage+1)}>Next</button></div></div>
        </>}
      </div>}
    </dialog>
  </>;
}

function ObjectiveForm({item,departments,owners,busy,error,conflict,onSubmit,onReload,onCancel}:{item:HqObjective|null;departments:HqDepartment[];owners:HqOwner[];busy:boolean;error:string;conflict:boolean;onSubmit:(event:FormEvent<HTMLFormElement>)=>void;onReload:()=>void;onCancel:()=>void}) {
  const [type,setType]=useState(item?.objective_type ?? 'project'); const [tracking,setTracking]=useState(item?.tracking_mode ?? 'manual');
  return <form className={s.form} onSubmit={onSubmit}>
    {error && <div role="alert">{error}{conflict && <button type="button" className={s.button} onClick={onReload}>Reload latest</button>}</div>}
    <label>Title<input name="title" required maxLength={160} defaultValue={item?.title ?? ''}/></label>
    <label>Description<textarea name="description" maxLength={4000} defaultValue={item?.description ?? ''}/></label>
    <label>Department<select name="department_id" required defaultValue={item?.department_id ?? ''}><option value="" disabled>Select department</option>{item && !departments.some(d=>d.id===item.department_id) && <option value={item.department_id}>{item.department_id} (inactive)</option>}{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
    <label>Owner<select name="owner_id" defaultValue={item?.owner_id ?? ''}><option value="">Unassigned</option>{item?.owner_id && !owners.some(o=>o.id===item.owner_id) && <option value={item.owner_id}>Reassignment needed</option>}{owners.map(o=><option key={o.id} value={o.id}>{ownerName(o)}</option>)}</select></label>
    <label>Priority<select name="priority" defaultValue={item?.priority ?? 'medium'}>{priorities.map(v=><option value={v} key={v}>{label(v)}</option>)}</select></label>
    <label>Status<select name="status" defaultValue={item?.status ?? 'draft'}>{statuses.map(v=><option value={v} key={v}>{label(v)}</option>)}</select></label>
    <label>Health<select name="health" defaultValue={item?.health ?? 'not_assessed'}>{healths.map(v=><option value={v} key={v}>{label(v)}</option>)}</select></label>
    <label>Objective type<select name="objective_type" value={type} onChange={e=>setType(e.target.value)}>{types.map(v=><option value={v} key={v}>{v === 'maintain' ? 'Maintain threshold' : v === 'project' ? 'Manual project completion' : v === 'milestones' ? 'Milestone-based completion' : `${label(v)} metric`}</option>)}</select></label>
    <label>Tracking<select name="tracking_mode" value={tracking} onChange={e=>setTracking(e.target.value)}><option value="manual">Manual</option><option value="milestones">Milestones</option><option value="automatic">Automatic (unavailable)</option></select></label>
    {tracking === 'automatic' && <><p className={s.formNote}>Automatic metrics are unavailable. Current value and progress will remain unavailable.</p><label>Reserved source<select name="metric_source_key" defaultValue={item?.metric_source_key ?? 'registered_users'}><option value="registered_users">Registered users</option><option value="golf_trips_created">Golf trips created</option></select></label></>}
    <label>Metric definition<textarea name="metric_definition" maxLength={1000} defaultValue={item?.metric_definition ?? ''}/></label>
    <label>Measurement unit<input name="measurement_unit" maxLength={80} defaultValue={item?.measurement_unit ?? ''}/></label>
    <label>Measurement period{type === 'maintain' ? ' (required)' : ''}<input name="measurement_period" required={type === 'maintain'} maxLength={120} defaultValue={item?.measurement_period ?? ''}/></label>
    <label>Baseline value<input name="baseline_value" type="number" step="any" defaultValue={item?.baseline_value ?? ''}/></label>
    <label>Target value<input name="target_value" type="number" step="any" defaultValue={item?.target_value ?? ''}/></label>
    {tracking === 'manual' && type !== 'milestones' && <label>Current value{type === 'project' ? ' (percentage)' : ''}<input name="current_value" type="number" step="any" defaultValue={item?.current_value ?? ''}/></label>}
    <label>Start date<input name="starts_on" type="date" defaultValue={item?.starts_on ?? ''}/></label><label>Deadline<input name="due_on" type="date" defaultValue={item?.due_on ?? ''}/></label>
    <div className={s.headerActions}><button className={`${s.button} ${s.primary}`} disabled={busy}>{busy ? 'Saving…' : 'Save objective'}</button><button type="button" className={s.button} disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}
