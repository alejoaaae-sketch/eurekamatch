import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { INITIAL_FREE_CREDITS, REFERRAL_CREDITS } from '@/lib/promo';

const sql = readFileSync('drizzle/migrations/0011_active_selection_slots_and_invite_only_credits.sql', 'utf8');

it('keeps the concrete launch rewards at 4 initial credits and 1 per referral', () => {
  expect(INITIAL_FREE_CREDITS).toBe(4);
  expect(REFERRAL_CREDITS).toBe(1);
});
it('revokes the free button recharge from every client role', () => {
  expect(sql).toContain('REVOKE EXECUTE ON FUNCTION public.claim_promo_recharge() FROM public, anon, authenticated');
});
it('removes the client call to the retired recharge RPC', () => {
  const source = readFileSync('src/pages/BuyPacks.tsx', 'utf8');
  expect(source).not.toContain("rpc('claim_promo_recharge')");
});
