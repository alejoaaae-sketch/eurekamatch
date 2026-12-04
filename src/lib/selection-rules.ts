export const FREE_SELECTION_LIMIT = 2;
export const ACTIVE_SELECTION_LIMIT = 5;
export const REPLACEMENT_COST = 1;
export const EXTRA_SELECTION_COST = 3;
export const SELECTION_DAYS = 90;

export const replacementCost = () => REPLACEMENT_COST;
export const additionCost = (historicalCount: number, activeCount: number) => {
  if (activeCount < FREE_SELECTION_LIMIT) return historicalCount < FREE_SELECTION_LIMIT ? 0 : REPLACEMENT_COST;
  return EXTRA_SELECTION_COST;
};
export const daysRemaining = (expiresAt: string, now = Date.now()) =>
  Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 86400000));
export const isSelectionActive = (pick: { app_type: string; expires_at?: string | null }, now = Date.now()) =>
  pick.app_type !== 'love' || Boolean(pick.expires_at && new Date(pick.expires_at).getTime() > now);
