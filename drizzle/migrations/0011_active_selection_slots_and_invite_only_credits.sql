ALTER TABLE public.global_config
  ADD COLUMN selection_expiry_days integer NOT NULL DEFAULT 90;
ALTER TABLE public.global_config
  ADD CONSTRAINT global_config_selection_expiry_days_check CHECK (selection_expiry_days BETWEEN 1 AND 3650);
COMMENT ON COLUMN public.global_config.selection_expiry_days IS 'Days a new love selection remains active; currently 90.';

ALTER TABLE public.picks DROP CONSTRAINT picks_selection_kind_check;

CREATE OR REPLACE FUNCTION public.enforce_pick_soft_delete_only()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('ysilegustas.selection_slots_migration',true)='on' THEN RETURN NEW; END IF;
  IF pg_trigger_depth()>1 THEN RETURN NEW; END IF;
  IF (to_jsonb(NEW)-'deleted_at') IS DISTINCT FROM (to_jsonb(OLD)-'deleted_at') THEN RAISE EXCEPTION 'Only deletion is allowed'; END IF;
  IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN RAISE EXCEPTION 'Deleted selections cannot be restored'; END IF;
  RETURN NEW;
END;
$$;
SELECT set_config('ysilegustas.selection_slots_migration','on',true);
UPDATE public.picks SET selection_kind='extra' WHERE selection_kind='conserved';
SELECT set_config('ysilegustas.selection_slots_migration','off',true);

CREATE OR REPLACE FUNCTION public.enforce_pick_soft_delete_only()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF pg_trigger_depth()>1 THEN RETURN NEW; END IF;
  IF (to_jsonb(NEW)-'deleted_at') IS DISTINCT FROM (to_jsonb(OLD)-'deleted_at') THEN RAISE EXCEPTION 'Only deletion is allowed'; END IF;
  IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN RAISE EXCEPTION 'Deleted selections cannot be restored'; END IF;
  RETURN NEW;
END;
$$;

ALTER TABLE public.picks
  ADD CONSTRAINT picks_selection_kind_check CHECK (selection_kind IN ('principal','extra'));
COMMENT ON COLUMN public.picks.keep_previous IS 'DEPRECATED: conserved selections were replaced by active extra slots; new inserts must keep this false.';

CREATE OR REPLACE FUNCTION public.charge_pick_replacement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_beta boolean;
  v_count integer;
  v_active integer;
  v_max integer;
  v_cost integer;
  v_expiry_days integer;
  v_old public.picks%rowtype;
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid()<>NEW.picker_id THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.picker_id::text,0));

  IF NEW.app_type='love' THEN
    IF NEW.keep_previous THEN
      RAISE EXCEPTION 'La opción de conservar elecciones ya no está disponible';
    END IF;
    v_expiry_days:=COALESCE((SELECT selection_expiry_days FROM public.global_config LIMIT 1),90);
    NEW.created_at:=now();
    NEW.expires_at:=now()+make_interval(days=>v_expiry_days);
    NEW.is_matched:=false;
    NEW.picked_user_id:=NULL;
    NEW.deleted_at:=NULL;

    IF NEW.replaced_pick_id IS NOT NULL THEN
      SELECT * INTO v_old
      FROM public.picks
      WHERE id=NEW.replaced_pick_id
        AND picker_id=NEW.picker_id
        AND app_type='love'
        AND deleted_at IS NULL
        AND is_matched=false
        AND expires_at>now()
      FOR UPDATE;
      IF v_old.id IS NULL THEN
        RAISE EXCEPTION 'La elección ya no está disponible';
      END IF;
      NEW.selection_kind:=v_old.selection_kind;
      v_cost:=1;
    ELSE
      SELECT count(*) INTO v_active
      FROM public.picks
      WHERE picker_id=NEW.picker_id
        AND app_type='love'
        AND deleted_at IS NULL
        AND is_matched=false
        AND expires_at>now();
      IF v_active>=5 THEN
        RAISE EXCEPTION 'Ya tienes 5 elecciones activas';
      END IF;
      SELECT count(*) INTO v_count
      FROM public.picks
      WHERE picker_id=NEW.picker_id AND app_type='love';
      IF v_active<2 THEN
        NEW.selection_kind:='principal';
        v_cost:=CASE WHEN v_count<2 THEN 0 ELSE 1 END;
      ELSE
        NEW.selection_kind:='extra';
        v_cost:=3;
      END IF;
    END IF;

    IF v_cost>0 THEN
      UPDATE public.user_pick_balance
      SET picks_remaining=picks_remaining-v_cost,total_used=total_used+v_cost
      WHERE user_id=NEW.picker_id AND picks_remaining>=v_cost;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'No tienes suficientes créditos';
      END IF;
    END IF;

    IF v_old.id IS NOT NULL THEN
      UPDATE public.picks SET deleted_at=now() WHERE id=v_old.id;
    END IF;
  ELSE
    IF NEW.selection_kind<>'principal' OR NEW.replaced_pick_id IS NOT NULL OR NEW.keep_previous OR NEW.expires_at IS NOT NULL THEN
      RAISE EXCEPTION 'Unsupported selection options';
    END IF;
    SELECT beta_mode INTO v_beta FROM public.global_config LIMIT 1;
    IF COALESCE(v_beta,false) THEN
      RETURN NEW;
    END IF;
    SELECT count(*) INTO v_count FROM public.picks WHERE picker_id=NEW.picker_id AND app_type=NEW.app_type;
    v_max:=public.get_effective_max_picks(NEW.app_type);
    IF v_count>=v_max THEN
      UPDATE public.user_pick_balance
      SET picks_remaining=picks_remaining-1,total_used=total_used+1
      WHERE user_id=NEW.picker_id AND picks_remaining>0;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'No picks remaining';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_pick_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_count integer; v_max integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.picker_id::text,0));
  v_max:=CASE WHEN NEW.app_type='love' THEN 5 ELSE public.get_effective_max_picks(NEW.app_type) END;
  SELECT count(*) INTO v_count
  FROM public.picks
  WHERE picker_id=NEW.picker_id
    AND app_type=NEW.app_type
    AND deleted_at IS NULL
    AND is_matched=false
    AND (app_type<>'love' OR expires_at>now());
  IF v_count>=v_max THEN
    RAISE EXCEPTION 'Has alcanzado el límite de % elecciones activas',v_max;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_promo_recharge() FROM public, anon, authenticated;
COMMENT ON FUNCTION public.claim_promo_recharge() IS 'DEPRECATED: launch 2026 credits are earned through referrals, not free button recharges.';