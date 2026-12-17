import type { HqMilestone, HqObjective } from './apiData';

export type ObjectiveProgress = { value: number | null; explanation: string };
export function objectiveProgress(objective: HqObjective, milestones?: Pick<HqMilestone, 'status'>[]): ObjectiveProgress {
  if (objective.tracking_mode === 'automatic') return { value: null, explanation: 'Automatic metric source unavailable.' };
  if (objective.tracking_mode === 'milestones' || objective.objective_type === 'milestones') {
    if (!milestones) return { value: null, explanation: 'Open the objective to load milestones.' };
    const active = milestones.filter(item => item.status !== 'cancelled');
    return active.length ? { value: Math.round(100 * active.filter(item => item.status === 'completed').length / active.length), explanation: `${active.filter(item => item.status === 'completed').length} of ${active.length} milestones complete.` } : { value: null, explanation: 'No active milestones.' };
  }
  if (objective.objective_type === 'maintain') return { value: null, explanation: 'Sustained achievement requires verified measurements across the defined period.' };
  const current = objective.current_value;
  if (current === null || !Number.isFinite(Number(current))) return { value: null, explanation: 'Current value unavailable.' };
  if (objective.objective_type === 'project') return { value: Math.max(0, Math.min(100, Math.round(Number(current)))), explanation: 'Manual completion percentage.' };
  const baseline = objective.baseline_value, target = objective.target_value;
  if (baseline === null || target === null || !Number.isFinite(Number(baseline)) || !Number.isFinite(Number(target))) return { value: null, explanation: 'Baseline or target unavailable.' };
  const distance = Number(target) - Number(baseline);
  if ((objective.objective_type === 'increase' && distance <= 0) || (objective.objective_type === 'decrease' && distance >= 0)) return { value: null, explanation: 'Baseline and target do not match the objective direction.' };
  return { value: Math.max(0, Math.min(100, Math.round(100 * (Number(current) - Number(baseline)) / distance))), explanation: 'Progress from baseline to target; shown between 0% and 100%.' };
}
