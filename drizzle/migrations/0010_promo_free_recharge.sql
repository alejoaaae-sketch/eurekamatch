CREATE OR REPLACE FUNCTION public.claim_promo_recharge()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_user uuid := auth.uid(); v_balance integer; v_add integer;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 SELECT picks_remaining INTO v_balance FROM public.user_pick_balance WHERE user_id=v_user FOR UPDATE;
 IF NOT FOUND THEN
  INSERT INTO public.user_pick_balance (user_id,picks_remaining,total_purchased,total_used) VALUES (v_user,0,0,0);
  v_balance := 0;
 END IF;
 IF v_balance>=3 THEN RAISE EXCEPTION 'Recarga no disponible: aún tienes créditos suficientes'; END IF;
 v_add := 5-v_balance;
 UPDATE public.user_pick_balance SET picks_remaining=picks_remaining+v_add,total_purchased=total_purchased+v_add WHERE user_id=v_user;
 INSERT INTO public.pack_purchases (user_id,pack_id,pack_name,picks_count,price,payment_method)
 VALUES (v_user,NULL,'Promoción 2026',v_add,0,'promo_2026');
 RETURN v_add;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_promo_recharge() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_promo_recharge() TO authenticated;