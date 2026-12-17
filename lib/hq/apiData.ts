import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Fields, Kind } from './apiValidation';

type BaseRecord = { id: string; revision: number; title: string; description: string; status: string; due_on: string | null; completed_at: string | null; created_at: string; updated_at: string };
export type HqObjective = BaseRecord & { department_id: string; owner_id: string | null; priority: string; health: string; objective_type: string; tracking_mode: string; baseline_value: number | null; target_value: number | null; current_value: number | null; metric_definition: string; measurement_unit: string; measurement_period: string | null; metric_source_key: string | null; metric_source_version: number | null; starts_on: string | null; archived_at: string | null };
export type HqMilestone = BaseRecord & { objective_id: string; threshold: number | null; criteria: string; evidence_reference: string };
export type HqTask = BaseRecord & { department_id: string; owner_id: string | null; priority: string; starts_on: string | null; objective_id: string | null; milestone_id: string | null; notes: string; archived_at: string | null };
export type HqRecord = HqObjective | HqMilestone | HqTask;
export type HqAudit = { id: number; entity_type: Kind; entity_id: string; action: string; actor_id: string | null; changed_fields: string[]; occurred_at: string };
export type HqOwner = { id: string; display_name: string | null; username: string | null };
export type HqDepartment = { id: string; name: string; active: boolean };
export type ListOptions = { page: number; limit: number; status?: string; department?: string; owner?: string; objective?: string; milestone?: string; archived?: 'active' | 'archived' | 'all'; search?: string };
export type Page<T> = { items: T[]; page: number; limit: number; hasMore: boolean };
export type DbError = { code?: string; message?: string };
export class DataError extends Error { constructor(public readonly databaseError: DbError) { super('Database operation failed.'); } }
const table: Record<Kind, string> = { objective:'hq_objectives', milestone:'hq_milestones', task:'hq_tasks' };
function unwrap<T>(result: { data: T | null; error: DbError | null }): T { if (result.error) throw new DataError(result.error); return result.data as T; }
function page<T>(rows: T[], options: {page:number;limit:number}): Page<T> { return { items: rows.slice(0,options.limit), page:options.page, limit:options.limit, hasMore:rows.length > options.limit }; }
export class HqData {
  constructor(private readonly db: SupabaseClient) {}
  async list(kind: Kind, opts: ListOptions): Promise<Page<HqRecord>> {
    let q = this.db.from(table[kind]).select('*');
    if (opts.status) q = q.eq('status',opts.status);
    if (opts.department) q = q.eq('department_id',opts.department);
    if (opts.owner) q = q.eq('owner_id',opts.owner);
    if (opts.objective) q = q.eq('objective_id',opts.objective);
    if (opts.milestone) q = q.eq('milestone_id',opts.milestone);
    if (kind !== 'milestone' && opts.archived !== 'all') q = opts.archived === 'archived' ? q.not('archived_at','is',null) : q.is('archived_at',null);
    if (opts.search) q = q.ilike('title', `%${opts.search.replace(/[\\%_]/g, '\\$&')}%`);
    const start = (opts.page-1)*opts.limit;
    const data = unwrap(await q.order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+opts.limit));
    return page((data ?? []) as HqRecord[],opts);
  }
  async get(kind: Kind, id: string): Promise<HqRecord | null> { return unwrap(await this.db.from(table[kind]).select('*').eq('id',id).maybeSingle()) as HqRecord | null; }
  async mutate(actor: string, kind: Kind, id: string | null, rev: number | null, action: 'create'|'update'|'archive'|'restore', fields: Fields): Promise<HqRecord> {
    return unwrap(await this.db.rpc('hq_mutate',{p_actor:actor,p_kind:kind,p_id:id,p_revision:rev,p_action:action,p_fields:fields})) as HqRecord;
  }
  async dependencies(id: string): Promise<string[]> { const rows = unwrap(await this.db.from('hq_task_dependencies').select('prerequisite_id').eq('task_id',id).order('prerequisite_id')); return (rows ?? []).map(row => row.prerequisite_id as string); }
  async setDependencies(actor: string, id: string, rev: number, prerequisites: string[]): Promise<HqRecord> { return unwrap(await this.db.rpc('hq_set_task_dependencies',{p_actor:actor,p_task:id,p_revision:rev,p_prerequisites:prerequisites})) as HqRecord; }
  async departments(): Promise<HqDepartment[]> { return (unwrap(await this.db.from('hq_departments').select('id,name,active').eq('active',true).order('name')) ?? []) as HqDepartment[]; }
  async owners(opts: {page:number;limit:number}): Promise<Page<HqOwner>> { const start=(opts.page-1)*opts.limit; const rows=unwrap(await this.db.from('profiles').select('id,display_name,username').eq('platform_role','admin').is('deleted_at',null).order('id').range(start,start+opts.limit)); return page((rows ?? []) as HqOwner[],opts); }
  async audit(kind: Kind, id: string, opts: {page:number;limit:number}): Promise<Page<HqAudit>> { const start=(opts.page-1)*opts.limit; const rows=unwrap(await this.db.from('hq_audit_events').select('id,entity_type,entity_id,action,actor_id,changed_fields,occurred_at').eq('entity_type',kind).eq('entity_id',id).order('occurred_at',{ascending:false}).order('id',{ascending:false}).range(start,start+opts.limit)); return page((rows ?? []) as HqAudit[],opts); }
}
