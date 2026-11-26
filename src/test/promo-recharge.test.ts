import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { canClaimPromoRecharge, promoRechargeAmount } from '@/lib/promo';

const sql = readFileSync('drizzle/migrations/0010_promo_free_recharge.sql', 'utf8');

it('offers the free recharge only below 3 credits', () => {
  expect(canClaimPromoRecharge(0)).toBe(true);
  expect(canClaimPromoRecharge(2)).toBe(true);
  expect(canClaimPromoRecharge(3)).toBe(false);
});
it('tops the balance up to 5 credits, never beyond', () => {
  expect(promoRechargeAmount(0)).toBe(5);
  expect(promoRechargeAmount(2)).toBe(3);
  expect(promoRechargeAmount(5)).toBe(0);
});
it('enforces the same limits on the server under the user lock, at zero price', () => {
  expect(sql).toContain('IF v_balance>=3 THEN RAISE EXCEPTION');
  expect(sql).toContain('v_add := 5-v_balance');
  expect(sql.indexOf('pg_advisory_xact_lock')).toBeLessThan(sql.indexOf('SELECT picks_remaining'));
  expect(sql).toContain("v_add,0,'promo_2026'");
  expect(sql).toContain('REVOKE EXECUTE ON FUNCTION public.claim_promo_recharge() FROM public, anon');
});
