import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const sql = readFileSync('drizzle/migrations/0011_active_selection_slots_and_invite_only_credits.sql', 'utf8');

it('converts conserved selections into active extra slots without deleting picks', () => {
  expect(sql).toContain("UPDATE public.picks SET selection_kind='extra' WHERE selection_kind='conserved'");
  expect(sql).toContain("CHECK (selection_kind IN ('principal','extra'))");
});
it('charges exactly once within the locked insertion', () => {
  expect(sql).toContain('pg_advisory_xact_lock');
  expect(sql).toContain('picks_remaining=picks_remaining-v_cost,total_used=total_used+v_cost');
  expect(sql).toContain('picks_remaining>=v_cost');
});
it('enforces five active selections before charging', () => {
  expect(sql).toContain("IF v_active>=5 THEN");
  expect(sql.indexOf('IF v_active>=5')).toBeLessThan(sql.indexOf('picks_remaining=picks_remaining-v_cost'));
  expect(sql).toContain("v_max:=CASE WHEN NEW.app_type='love' THEN 5");
});
it('charges 1 for replacement and 3 for an extra active slot', () => {
  expect(sql).toContain('NEW.selection_kind:=v_old.selection_kind;');
  expect(sql).toContain('v_cost:=1;');
  expect(sql).toContain("NEW.selection_kind:='extra';");
  expect(sql).toContain('v_cost:=3;');
});
it('uses the configurable expiry, initially 90 days', () => {
  expect(sql).toContain('selection_expiry_days integer NOT NULL DEFAULT 90');
  expect(sql).toContain('make_interval(days=>v_expiry_days)');
});
it('rejects attempts to keep a replaced selection', () => {
  expect(sql).toContain('IF NEW.keep_previous THEN');
  expect(sql).toContain('La opción de conservar elecciones ya no está disponible');
});
it('restores the direct-update guard after converting existing rows', () => {
  const finalGuard = sql.slice(sql.lastIndexOf('CREATE OR REPLACE FUNCTION public.enforce_pick_soft_delete_only()'));
  expect(finalGuard).not.toContain('selection_slots_migration');
  expect(finalGuard).toContain('Only deletion is allowed');
});
