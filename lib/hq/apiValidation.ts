export type Kind = 'objective' | 'milestone' | 'task';
export type Fields = Record<string, string | number | null>;
export class InputError extends Error {}
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuid(value: unknown): string {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new InputError('Invalid identifier.');
  return value;
}
export function revision(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1 || (value as number) > 2147483647) throw new InputError('A valid revision is required.');
  return value as number;
}
const status: Record<Kind, readonly string[]> = {
  objective: ['draft','not_started','in_progress','on_hold','completed','cancelled'],
  milestone: ['pending','in_progress','completed','cancelled'],
  task: ['backlog','to_do','in_progress','in_review','blocked','completed','cancelled'],
};
const common = ['title','description','status','due_on'];
const allowed: Record<Kind, readonly string[]> = {
  objective: [...common,'department_id','owner_id','priority','health','objective_type','tracking_mode','baseline_value','target_value','current_value','metric_definition','measurement_unit','measurement_period','metric_source_key','metric_source_version','starts_on'],
  milestone: [...common,'objective_id','threshold','criteria','evidence_reference'],
  task: [...common,'department_id','owner_id','priority','starts_on','objective_id','milestone_id','notes'],
};
const required: Record<Kind, readonly string[]> = {
  objective: ['title','department_id','priority','status','objective_type','tracking_mode'],
  milestone: ['objective_id','title','status'], task: ['title','department_id','priority','status'],
};
const enums: Record<string, readonly string[]> = {
  priority: ['urgent','high','medium','low'], health: ['not_assessed','on_track','at_risk','behind_schedule'],
  objective_type: ['increase','decrease','maintain','project','milestones'], tracking_mode: ['manual','milestones','automatic'],
  metric_source_key: ['registered_users','golf_trips_created'],
};
const lengths: Record<string, number> = { title:160, description:4000, notes:4000, criteria:1000, evidence_reference:1000, metric_definition:1000, measurement_unit:80, measurement_period:120, department_id:40 };
const nullable = new Set(['owner_id','objective_id','milestone_id','starts_on','due_on','threshold','baseline_value','target_value','current_value','measurement_period','metric_source_key','metric_source_version']);
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError('Expected a JSON object.');
  return value as Record<string, unknown>;
}
export function exactKeys(value: Record<string, unknown>, keys: readonly string[]) {
  if (Object.keys(value).some(key => !keys.includes(key))) throw new InputError('Unexpected field.');
}
export function parseFields(kind: Kind, value: unknown, create: boolean): Fields {
  const input = record(value); exactKeys(input, allowed[kind]);
  if (create && required[kind].some(key => input[key] === undefined || input[key] === null)) throw new InputError('Required field missing.');
  if (!create && Object.keys(input).length === 0) throw new InputError('No changes supplied.');
  const result: Fields = {};
  for (const [key, item] of Object.entries(input)) {
    if (item === null) { if (!nullable.has(key) || (kind === 'milestone' && key === 'objective_id')) throw new InputError(`Invalid ${key}.`); result[key] = null; continue; }
    if (['owner_id','objective_id','milestone_id'].includes(key)) { result[key] = uuid(item); continue; }
    if (['baseline_value','target_value','current_value','threshold'].includes(key)) { if (typeof item !== 'number' || !Number.isFinite(item) || Math.abs(item) > 1e15) throw new InputError(`Invalid ${key}.`); result[key] = item; continue; }
    if (key === 'metric_source_version') { if (item !== 1) throw new InputError('Invalid source version.'); result[key] = 1; continue; }
    if (typeof item !== 'string') throw new InputError(`Invalid ${key}.`);
    if (key === 'status' && !status[kind].includes(item)) throw new InputError('Invalid status.');
    if (enums[key] && !enums[key].includes(item)) throw new InputError(`Invalid ${key}.`);
    if (lengths[key] !== undefined && (item.length > lengths[key] || (['title','department_id','measurement_period'].includes(key) && !item.trim()))) throw new InputError(`Invalid ${key}.`);
    if (key === 'department_id' && !/^[a-z][a-z0-9_]{1,39}$/.test(item)) throw new InputError('Invalid department.');
    if (key.endsWith('_on')) { const date = /^\d{4}-\d{2}-\d{2}$/.test(item) ? new Date(`${item}T00:00:00Z`) : new Date(NaN); if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== item) throw new InputError(`Invalid ${key}.`); }
    result[key] = item;
  }
  return result;
}
export function parsePage(params: URLSearchParams) {
  const parse = (name: string, fallback: number, max: number) => { const raw = params.get(name); if (raw === null) return fallback; if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > max) throw new InputError(`Invalid ${name}.`); return Number(raw); };
  return { page: parse('page', 1, 10000), limit: parse('limit', 25, 100) };
}
export function queryKeys(params: URLSearchParams, allowedKeys: readonly string[]) {
  for (const key of params.keys()) if (!allowedKeys.includes(key) || params.getAll(key).length !== 1) throw new InputError('Invalid query parameter.');
}
export function parseStatus(kind: Kind, value: string) { if (!status[kind].includes(value)) throw new InputError('Invalid status.'); return value; }
