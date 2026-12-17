-- Local development migration; production review and hosted application remain outstanding.
-- Mutations are available only to the trusted server role after server-side authentication.
begin;

create table public.hq_departments (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text not null unique check (length(name) between 1 and 80),
  active boolean not null default true
);
insert into public.hq_departments (id, name) values
 ('executive','Executive'), ('product_development','Product & Development'), ('growth','Growth'),
 ('marketing','Marketing'), ('advertising','Advertising'), ('partnerships','Partnerships'),
 ('finance','Finance'), ('operations','Operations'), ('legal_compliance','Legal & Compliance');

create table public.hq_objectives (
 id uuid primary key default gen_random_uuid(), title text not null check (length(trim(title)) between 1 and 160),
 description text not null default '' check (length(description) <= 4000),
 department_id text not null references public.hq_departments(id), owner_id uuid references public.profiles(id) on delete set null,
 priority text not null check (priority in ('urgent','high','medium','low')),
 status text not null check (status in ('draft','not_started','in_progress','on_hold','completed','cancelled')),
 health text not null default 'not_assessed' check (health in ('not_assessed','on_track','at_risk','behind_schedule')),
 objective_type text not null check (objective_type in ('increase','decrease','maintain','project','milestones')),
 tracking_mode text not null check (tracking_mode in ('manual','milestones','automatic')),
 baseline_value numeric, target_value numeric, current_value numeric,
 metric_definition text not null default '' check (length(metric_definition) <= 1000),
 measurement_unit text not null default '' check (length(measurement_unit) <= 80),
 measurement_period text check (measurement_period is null or length(trim(measurement_period)) between 1 and 120),
 metric_source_key text, metric_source_version integer,
 starts_on date, due_on date, completed_at timestamptz, archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), revision integer not null default 1 check (revision > 0),
 check (starts_on is null or due_on is null or due_on >= starts_on),
 check (objective_type <> 'maintain' or measurement_period is not null),
 check ((tracking_mode = 'automatic' and metric_source_key is not null and metric_source_version is not null) or (tracking_mode <> 'automatic' and metric_source_key is null and metric_source_version is null)),
 check ((status = 'completed') = (completed_at is not null))
);

create table public.hq_milestones (
 id uuid primary key default gen_random_uuid(), objective_id uuid not null references public.hq_objectives(id) on delete restrict,
 title text not null check (length(trim(title)) between 1 and 160), description text not null default '' check (length(description) <= 4000),
 threshold numeric, criteria text not null default '' check (length(criteria) <= 1000), due_on date,
 status text not null check (status in ('pending','in_progress','completed','cancelled')),
 evidence_reference text not null default '' check (length(evidence_reference) <= 1000), completed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), revision integer not null default 1 check (revision > 0),
 unique (id, objective_id), check ((status = 'completed') = (completed_at is not null))
);

create table public.hq_tasks (
 id uuid primary key default gen_random_uuid(), title text not null check (length(trim(title)) between 1 and 160),
 description text not null default '' check (length(description) <= 4000), department_id text not null references public.hq_departments(id),
 owner_id uuid references public.profiles(id) on delete set null, priority text not null check (priority in ('urgent','high','medium','low')),
 status text not null check (status in ('backlog','to_do','in_progress','in_review','blocked','completed','cancelled')),
 starts_on date, due_on date, objective_id uuid references public.hq_objectives(id) on delete restrict, milestone_id uuid,
 notes text not null default '' check (length(notes) <= 4000), completed_at timestamptz, archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), revision integer not null default 1 check (revision > 0),
 foreign key (milestone_id, objective_id) references public.hq_milestones(id, objective_id) on delete restrict,
 check (milestone_id is null or objective_id is not null), check (starts_on is null or due_on is null or due_on >= starts_on),
 check ((status = 'completed') = (completed_at is not null))
);

create table public.hq_task_dependencies (
 task_id uuid not null references public.hq_tasks(id) on delete restrict,
 prerequisite_id uuid not null references public.hq_tasks(id) on delete restrict,
 primary key (task_id, prerequisite_id), check (task_id <> prerequisite_id)
);
create table public.hq_audit_events (
 id bigint generated always as identity primary key, entity_type text not null check (entity_type in ('objective','milestone','task')),
 entity_id uuid not null, action text not null, actor_id uuid references public.profiles(id) on delete set null,
 changed_fields text[] not null default '{}', occurred_at timestamptz not null default now()
);
create index hq_objectives_list_idx on public.hq_objectives (archived_at, department_id, status, due_on, id);
create index hq_tasks_list_idx on public.hq_tasks (archived_at, department_id, status, due_on, id);
create index hq_milestones_objective_idx on public.hq_milestones (objective_id, due_on, id);
create index hq_audit_entity_idx on public.hq_audit_events (entity_type, entity_id, occurred_at desc, id desc);

alter table public.hq_departments enable row level security;
alter table public.hq_objectives enable row level security;
alter table public.hq_milestones enable row level security;
alter table public.hq_tasks enable row level security;
alter table public.hq_task_dependencies enable row level security;
alter table public.hq_audit_events enable row level security;
revoke all on public.hq_departments, public.hq_objectives, public.hq_milestones, public.hq_tasks, public.hq_task_dependencies, public.hq_audit_events from public, anon, authenticated;

-- The actor is supplied only by the trusted server after validating its session, never by a browser.
create function public.hq_require_admin(p_actor uuid) returns void
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  perform 1 from public.profiles where id = p_actor and platform_role = 'admin' and deleted_at is null for share;
  if not found then raise exception 'HQ administrator required' using errcode = '42501'; end if;
end $$;

create function public.hq_mutate(p_actor uuid, p_kind text, p_id uuid, p_revision integer, p_action text, p_fields jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_table text; v_allowed text[]; v_key text; v_old jsonb; v_new jsonb; v_changed text[];
  v_assignments text; v_now timestamptz := clock_timestamp(); v_owner uuid;
begin
  perform public.hq_require_admin(p_actor);
  if p_kind = 'objective' then
    v_table := 'hq_objectives';
    v_allowed := array['title','description','department_id','owner_id','priority','status','health','objective_type','tracking_mode','baseline_value','target_value','current_value','metric_definition','measurement_unit','measurement_period','metric_source_key','metric_source_version','starts_on','due_on'];
  elsif p_kind = 'milestone' then
    v_table := 'hq_milestones';
    v_allowed := array['objective_id','title','description','threshold','criteria','due_on','status','evidence_reference'];
  elsif p_kind = 'task' then
    v_table := 'hq_tasks';
    v_allowed := array['title','description','department_id','owner_id','priority','status','starts_on','due_on','objective_id','milestone_id','notes'];
  else raise exception 'Unknown entity type' using errcode = '22023'; end if;
  if p_action is null or p_action not in ('create','update','archive','restore') or p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'Invalid mutation' using errcode = '22023';
  end if;
  for v_key in select jsonb_object_keys(p_fields) loop
    if not v_key = any(v_allowed) then raise exception 'Unknown field: %', v_key using errcode = '22023'; end if;
  end loop;
  if p_action in ('archive','restore') and (p_kind = 'milestone' or p_fields <> '{}'::jsonb) then
    raise exception 'Invalid archive operation' using errcode = '22023';
  end if;
  if p_action = 'create' then
    if p_id is not null or p_revision is not null then raise exception 'Invalid create revision' using errcode = '22023'; end if;
    p_id := gen_random_uuid();
    v_new := case p_kind
      when 'objective' then '{"description":"","health":"not_assessed","metric_definition":"","measurement_unit":""}'::jsonb
      when 'milestone' then '{"description":"","criteria":"","evidence_reference":""}'::jsonb
      else '{"description":"","notes":""}'::jsonb end || p_fields || jsonb_build_object('id',p_id,'created_at',v_now,'updated_at',v_now,'revision',1);
  else
    if p_id is null or p_revision is null or p_revision < 1 then raise exception 'Revision required' using errcode = '22023'; end if;
    execute format('select to_jsonb(t) from public.%I t where id = $1 for update',v_table) into v_old using p_id;
    if v_old is null then raise exception 'Record not found' using errcode = 'P0002'; end if;
    if (v_old->>'revision')::integer <> p_revision then raise exception 'Revision conflict' using errcode = '40001'; end if;
    if p_kind <> 'milestone' then
      if p_action = 'archive' and v_old->>'archived_at' is not null then raise exception 'Already archived' using errcode = '22023'; end if;
      if p_action = 'restore' and v_old->>'archived_at' is null then raise exception 'Not archived' using errcode = '22023'; end if;
      if p_action = 'update' and v_old->>'archived_at' is not null then raise exception 'Restore before editing' using errcode = '22023'; end if;
      if p_action = 'archive' and ((p_kind = 'objective' and v_old->>'status' not in ('completed','cancelled')) or (p_kind = 'task' and v_old->>'status' <> 'completed')) then
        raise exception 'Record is not eligible for archive' using errcode = '22023';
      end if;
    end if;
    v_new := v_old || p_fields || jsonb_build_object('updated_at',v_now,'revision',p_revision+1);
    if p_action = 'archive' then v_new := v_new || jsonb_build_object('archived_at',v_now); end if;
    if p_action = 'restore' then v_new := v_new || jsonb_build_object('archived_at',null); end if;
  end if;
  if v_new->>'status' = 'completed' then
    v_new := v_new || jsonb_build_object('completed_at',coalesce(v_old->>'completed_at',v_now::text));
  else v_new := v_new || jsonb_build_object('completed_at',null); end if;
  if p_kind = 'objective' and v_new->>'tracking_mode' = 'automatic' then
    -- Registry identifiers reserve future integrations; no automatic reader is enabled here.
    if v_new->>'metric_source_key' not in ('registered_users','golf_trips_created') or v_new->>'metric_source_version' <> '1' or v_new->>'current_value' is not null then
      raise exception 'Automatic source unavailable or invalid' using errcode = '22023';
    end if;
  end if;
  if p_kind <> 'milestone' and v_new->>'owner_id' is not null then
    v_owner := (v_new->>'owner_id')::uuid;
    -- An unchanged owner may have lost access; they remain visible for reassignment.
    if p_action = 'create' or (p_fields ? 'owner_id' and v_new->>'owner_id' is distinct from v_old->>'owner_id') then
      perform 1 from public.profiles where id = v_owner and platform_role = 'admin' and deleted_at is null for share;
      if not found then raise exception 'Owner is not eligible' using errcode = '22023'; end if;
    end if;
  end if;
  select array_agg(key order by key) into v_changed from jsonb_each(p_fields) where p_action = 'create' or value is distinct from v_old->key;
  if p_action in ('archive','restore') then v_changed := array['archived_at']; end if;
  if p_action = 'create' then
    execute format('insert into public.%I select (jsonb_populate_record(null::public.%I,$1)).* returning to_jsonb(%I.*)',v_table,v_table,v_table) into v_new using v_new;
  else
    select string_agg(format('%1$I = (jsonb_populate_record(null::public.%2$I,$1)).%1$I',a.attname,v_table),',' order by a.attnum) into v_assignments
      from pg_attribute a where a.attrelid = format('public.%I',v_table)::regclass and a.attnum > 0 and not a.attisdropped and a.attname <> 'id';
    execute format('update public.%I set %s where id = $2 returning to_jsonb(%I.*)',v_table,v_assignments,v_table) into v_new using v_new,p_id;
  end if;
  insert into public.hq_audit_events(entity_type,entity_id,action,actor_id,changed_fields)
    values (p_kind,p_id,p_action,p_actor,coalesce(v_changed,'{}'::text[]));
  return v_new;
end $$;

-- Graph writes all acquire the same transaction lock before reading the graph. READ COMMITTED
-- ensures the graph query sees the transaction that released that lock; other isolation levels fail closed.
create function public.hq_set_task_dependencies(p_actor uuid, p_task uuid, p_revision integer, p_prerequisites uuid[])
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_task public.hq_tasks; v_count integer;
begin
  perform public.hq_require_admin(p_actor);
  if current_setting('transaction_isolation') <> 'read committed' then raise exception 'Dependency updates require read committed' using errcode = '25001'; end if;
  if p_task is null or p_revision is null or p_prerequisites is null or cardinality(p_prerequisites) > 100 or array_position(p_prerequisites,null) is not null then raise exception 'Invalid dependencies' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(121328, 2);
  select * into v_task from public.hq_tasks where id = p_task for update;
  if not found then raise exception 'Task not found' using errcode = 'P0002'; end if;
  if v_task.revision <> p_revision then raise exception 'Revision conflict' using errcode = '40001'; end if;
  if v_task.archived_at is not null then raise exception 'Restore before editing' using errcode = '22023'; end if;
  select count(distinct x) into v_count from unnest(p_prerequisites) x;
  if v_count <> cardinality(p_prerequisites) or p_task = any(p_prerequisites) then raise exception 'Duplicate or self dependency' using errcode = '22023'; end if;
  if (select count(*) from public.hq_tasks where id = any(p_prerequisites)) <> v_count then raise exception 'Prerequisite not found' using errcode = '22023'; end if;
  if exists (with recursive reachable(id) as (
      select unnest(p_prerequisites) union select d.prerequisite_id from public.hq_task_dependencies d join reachable r on d.task_id = r.id where d.task_id <> p_task
    ) select 1 from reachable where id = p_task) then raise exception 'Dependency cycle' using errcode = '22023'; end if;
  delete from public.hq_task_dependencies where task_id = p_task;
  insert into public.hq_task_dependencies(task_id,prerequisite_id) select p_task, x from unnest(p_prerequisites) x;
  update public.hq_tasks set revision = revision + 1, updated_at = clock_timestamp() where id = p_task returning * into v_task;
  insert into public.hq_audit_events(entity_type,entity_id,action,actor_id,changed_fields) values ('task',p_task,'dependencies',p_actor,array['dependencies']);
  return to_jsonb(v_task);
end $$;

-- The existing deletion workflow tombstones profiles. Remove assignments immediately and
-- anonymize historical actors without retaining copied names or emails.
create function public.hq_profile_tombstone() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if old.deleted_at is null and new.deleted_at is not null then
    with changed as (update public.hq_objectives set owner_id = null, revision = revision + 1, updated_at = clock_timestamp() where owner_id = new.id returning id)
      insert into public.hq_audit_events(entity_type,entity_id,action,actor_id,changed_fields) select 'objective',id,'owner_removed',null,array['owner_id'] from changed;
    with changed as (update public.hq_tasks set owner_id = null, revision = revision + 1, updated_at = clock_timestamp() where owner_id = new.id returning id)
      insert into public.hq_audit_events(entity_type,entity_id,action,actor_id,changed_fields) select 'task',id,'owner_removed',null,array['owner_id'] from changed;
    update public.hq_audit_events set actor_id = null where actor_id = new.id;
  end if;
  return new;
end $$;
create trigger hq_profile_tombstone after update of deleted_at on public.profiles for each row execute function public.hq_profile_tombstone();

revoke all on function public.hq_require_admin(uuid), public.hq_mutate(uuid,text,uuid,integer,text,jsonb), public.hq_set_task_dependencies(uuid,uuid,integer,uuid[]), public.hq_profile_tombstone() from public, anon, authenticated;
grant execute on function public.hq_mutate(uuid,text,uuid,integer,text,jsonb), public.hq_set_task_dependencies(uuid,uuid,integer,uuid[]) to service_role;
revoke insert, update, delete, truncate on public.hq_departments, public.hq_objectives, public.hq_milestones, public.hq_tasks, public.hq_task_dependencies, public.hq_audit_events from service_role;
grant select on public.hq_departments, public.hq_objectives, public.hq_milestones, public.hq_tasks, public.hq_task_dependencies, public.hq_audit_events to service_role;

commit;
