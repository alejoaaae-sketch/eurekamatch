// Promoción 2026: free top-up rules mirrored by the claim_promo_recharge RPC.
export const PROMO_RECHARGE_BELOW = 3;
export const PROMO_RECHARGE_TARGET = 5;
export const PROMO_2027_NOTICE = 'A partir de 2027, mantener tus elecciones puede empezar a costar dinero.';

export function canClaimPromoRecharge(balance: number): boolean {
  return balance < PROMO_RECHARGE_BELOW;
}
export function promoRechargeAmount(balance: number): number {
  return canClaimPromoRecharge(balance) ? PROMO_RECHARGE_TARGET - balance : 0;
}
