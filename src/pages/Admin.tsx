import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, Settings, Globe, Megaphone, Users, Save, Bell, BarChart3 } from "lucide-react";
import AdminDashboard from "@/components/AdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AppConfigRow {
  id: string;
  app_mode: string;
  max_picks: number | "";
  free_changes_per_month: number | "";
  price_per_change: number | "";
  enabled: boolean;
}

interface GlobalConfigRow {
  id: string;
  max_new_users_per_day: number;
  selection_expiry_days: number;
  enabled_languages: string[];
  enabled_countries: string[];
  promo_enabled: boolean;
  promo_start: string | null;
  promo_end: string | null;
  promo_max_picks_override: number | null;
  verify_mobile: boolean;
  verify_email: boolean;
  beta_mode: boolean;
  referral_enabled: boolean;
  notifications_enabled: boolean;
  notification_sms_template: string;
  beta_countries: string[];
  notification_countries: string[];
  payment_countries: string[];
  max_notifications_per_user: number;
  max_notifications_per_recipient_month: number;
  max_notifications_per_recipient_total: number;
}

const Admin = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdmin();

  const [appConfigs, setAppConfigs] = useState<AppConfigRow[]>([]);
  const [globalConfig, setGlobalConfig] = useState<GlobalConfigRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable state for global config
  const [globalForm, setGlobalForm] = useState({
    max_new_users_per_day: 0,
    selection_expiry_days: 90,
    enabled_languages: "",
    enabled_countries: "",
    promo_enabled: false,
    promo_start: "",
    promo_end: "",
    promo_max_picks_override: "",
    verify_mobile: false,
    verify_email: true,
    beta_mode: true,
    referral_enabled: false,
    notifications_enabled: false,
    notification_sms_template: "",
    beta_countries: "",
    notification_countries: "",
    payment_countries: "",
    max_notifications_per_user: 2,
    max_notifications_per_recipient_month: 5,
    max_notifications_per_recipient_total: 10,
  });

  useEffect(() => {
    if (!authLoading && !adminLoading) {
      if (!user) {
        navigate("/login");
      } else if (!isAdmin) {
        navigate("/home");
      }
    }
  }, [user, isAdmin, authLoading, adminLoading, navigate]);

  useEffect(() => {
    if (isAdmin) fetchAll();
  }, [isAdmin]);

  const fetchAll = async () => {
    setLoading(true);
    const [modeRes, globalRes] = await Promise.all([
      supabase.from("app_config").select("*").order("app_mode"),
      supabase.from("global_config").select("*").limit(1).single(),
    ]);

    if (modeRes.data) setAppConfigs(modeRes.data as unknown as AppConfigRow[]);
    if (globalRes.data) {
      const g = globalRes.data as unknown as GlobalConfigRow;
      setGlobalConfig(g);
      setGlobalForm({
        max_new_users_per_day: g.max_new_users_per_day,
        selection_expiry_days: g.selection_expiry_days ?? 90,
        enabled_languages: g.enabled_languages.join(", "),
        enabled_countries: g.enabled_countries.join(", "),
        promo_enabled: g.promo_enabled,
        promo_start: g.promo_start ? g.promo_start.slice(0, 16) : "",
        promo_end: g.promo_end ? g.promo_end.slice(0, 16) : "",
        promo_max_picks_override: g.promo_max_picks_override?.toString() ?? "",
        verify_mobile: g.verify_mobile,
        verify_email: g.verify_email,
        beta_mode: g.beta_mode,
        referral_enabled: (g as any).referral_enabled ?? false,
        notifications_enabled: g.notifications_enabled,
        notification_sms_template: g.notification_sms_template,
        beta_countries: g.beta_countries?.join(", ") ?? "",
        notification_countries: g.notification_countries?.join(", ") ?? "",
        payment_countries: (g as any).payment_countries?.join(", ") ?? "",
        max_notifications_per_user: (g as any).max_notifications_per_user ?? 2,
        max_notifications_per_recipient_month: (g as any).max_notifications_per_recipient_month ?? 5,
        max_notifications_per_recipient_total: (g as any).max_notifications_per_recipient_total ?? 10,
      });
    }
    setLoading(false);
  };

  const updateAppConfig = async (config: AppConfigRow) => {
    setSaving(true);
    const { data, error } = await supabase
      .from("app_config")
      .update({
        max_picks: Number(config.max_picks) || 1,
        free_changes_per_month: Number(config.free_changes_per_month) || 0,
        price_per_change: Number(config.price_per_change) || 0,
        enabled: config.enabled,
      })
      .eq("id", config.id)
      .select();

    if (error) {
      console.error("Error updating app_config:", error);
      toast.error(`Error: ${error.message}`);
    } else if (!data || data.length === 0) {
      toast.error("No se pudo guardar. Verifica permisos de admin.");
    } else {
      toast.success(`${config.app_mode} actualizado`);
      await fetchAll();
    }
    setSaving(false);
  };

  const updateGlobalConfig = async () => {
    if (!globalConfig) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("global_config")
      .update({
        max_new_users_per_day: globalForm.max_new_users_per_day,
        selection_expiry_days: globalForm.selection_expiry_days,
        enabled_languages: globalForm.enabled_languages.split(",").map((s) => s.trim()).filter(Boolean),
        enabled_countries: globalForm.enabled_countries.split(",").map((s) => s.trim()).filter(Boolean),
        promo_enabled: globalForm.promo_enabled,
        promo_start: globalForm.promo_start || null,
        promo_end: globalForm.promo_end || null,
        promo_max_picks_override: globalForm.promo_max_picks_override ? parseInt(globalForm.promo_max_picks_override) : null,
        verify_mobile: globalForm.verify_mobile,
        verify_email: globalForm.verify_email,
        beta_mode: globalForm.beta_mode,
        referral_enabled: globalForm.referral_enabled,
        notifications_enabled: globalForm.notifications_enabled,
        notification_sms_template: globalForm.notification_sms_template,
        beta_countries: globalForm.beta_countries.split(",").map((s: string) => s.trim()).filter(Boolean),
        notification_countries: globalForm.notification_countries.split(",").map((s: string) => s.trim()).filter(Boolean),
        payment_countries: globalForm.payment_countries.split(",").map((s: string) => s.trim()).filter(Boolean),
        max_notifications_per_user: globalForm.max_notifications_per_user,
        max_notifications_per_recipient_month: globalForm.max_notifications_per_recipient_month,
        max_notifications_per_recipient_total: globalForm.max_notifications_per_recipient_total,
      } as any)
      .eq("id", globalConfig.id)
      .select();

    if (error) {
      console.error("Error updating global_config:", error);
      toast.error(`Error: ${error.message}`);
    } else if (!data || data.length === 0) {
      toast.error("No se pudo guardar. Verifica permisos de admin.");
    } else {
      toast.success("Configuración global guardada");
      await fetchAll();
    }
    setSaving(false);
  };

  const setAppField = (index: number, field: keyof AppConfigRow, value: any) => {
    setAppConfigs((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };

  if (authLoading || adminLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/profile")}
            className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Admin Panel
          </h1>
        </div>
      </header>

      <div className="flex-1 px-4 py-6 max-w-2xl mx-auto w-full">
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="dashboard" className="text-xs gap-1">
              <BarChart3 className="w-3.5 h-3.5" />
              Stats
            </TabsTrigger>
            <TabsTrigger value="modes" className="text-xs gap-1">
              <Users className="w-3.5 h-3.5" />
              Modos
            </TabsTrigger>
            <TabsTrigger value="global" className="text-xs gap-1">
              <Globe className="w-3.5 h-3.5" />
              Global
            </TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs gap-1">
              <Bell className="w-3.5 h-3.5" />
              Notif.
            </TabsTrigger>
            <TabsTrigger value="promo" className="text-xs gap-1">
              <Megaphone className="w-3.5 h-3.5" />
              Promo
            </TabsTrigger>
          </TabsList>

          {/* === DASHBOARD TAB === */}
          <TabsContent value="dashboard">
            <AdminDashboard />
          </TabsContent>


          {/* === MODES TAB === */}
          <TabsContent value="modes" className="space-y-6">
            {appConfigs.map((config, idx) => (
              <div key={config.id} className="glass-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground capitalize">{config.app_mode}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Activo</span>
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={(v) => setAppField(idx, "enabled", v)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Max picks</label>
                    <Input
                      type="number"
                      min={1}
                      value={config.max_picks}
                      onChange={(e) => setAppField(idx, "max_picks", e.target.value === "" ? "" : Number(e.target.value))}
                      onBlur={() => { if (config.max_picks === "" || isNaN(Number(config.max_picks))) setAppField(idx, "max_picks", 1); }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Cambios gratis/mes</label>
                    <Input
                      type="number"
                      min={0}
                      value={config.free_changes_per_month}
                      onChange={(e) => setAppField(idx, "free_changes_per_month", e.target.value === "" ? "" : Number(e.target.value))}
                      onBlur={() => { if (config.free_changes_per_month === "" || isNaN(Number(config.free_changes_per_month))) setAppField(idx, "free_changes_per_month", 0); }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Precio/cambio (€)</label>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={config.price_per_change}
                      onChange={(e) => setAppField(idx, "price_per_change", e.target.value === "" ? "" : Number(e.target.value))}
                      onBlur={() => { if (config.price_per_change === "" || isNaN(Number(config.price_per_change))) setAppField(idx, "price_per_change", 0); }}
                    />
                  </div>
                </div>

                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => updateAppConfig(config)}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" /> Guardar {config.app_mode}</>}
                </Button>
              </div>
            ))}
          </TabsContent>

          {/* === GLOBAL TAB === */}
          <TabsContent value="global" className="space-y-4">
            <div className="glass-card p-5 space-y-4">
              <h3 className="text-base font-semibold text-foreground">Configuración Global</h3>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Nuevos usuarios/día (0 = sin límite)</label>
                <Input
                  type="number"
                  min={0}
                  value={globalForm.max_new_users_per_day}
                  onChange={(e) => setGlobalForm((p) => ({ ...p, max_new_users_per_day: parseInt(e.target.value) || 0 }))}
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Días de vigencia de cada elección</label>
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={globalForm.selection_expiry_days}
                  onChange={(e) => setGlobalForm((p) => ({ ...p, selection_expiry_days: parseInt(e.target.value) || 90 }))}
                />
                <p className="mt-1 text-xs text-muted-foreground">Se aplica a las nuevas elecciones y sustituciones. Valor actual recomendado: 90.</p>
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Idiomas habilitados (separados por coma)</label>
                <Input
                  value={globalForm.enabled_languages}
                  onChange={(e) => setGlobalForm((p) => ({ ...p, enabled_languages: e.target.value }))}
                  placeholder="es, en, eu"
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Países habilitados (separados por coma)</label>
                <Input
                  value={globalForm.enabled_countries}
                  onChange={(e) => setGlobalForm((p) => ({ ...p, enabled_countries: e.target.value }))}
                  placeholder="ES, FR"
                />
              </div>

              {/* Beta & Verification toggles */}
              <div className="space-y-3 pt-2 border-t border-border/50">
                <h4 className="text-sm font-medium text-foreground">Pagos y Verificaciones</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-foreground">Modo Beta (sin pagos)</span>
                    <p className="text-xs text-muted-foreground">Desactiva todos los cobros por cambio de pick</p>
                  </div>
                  <Switch
                    checked={globalForm.beta_mode}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, beta_mode: v }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-foreground">Promoción de referidos</span>
                    <p className="text-xs text-muted-foreground">Muestra el banner de invitar amigos</p>
                  </div>
                  <Switch
                    checked={globalForm.referral_enabled}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, referral_enabled: v }))}
                  />
                </div>
                {!globalForm.beta_mode && (
                  <div className="ml-4 animate-fade-in-up">
                    <label className="text-xs text-muted-foreground mb-1 block">Países con pagos reales activos (vacío = todos)</label>
                    <Input
                      value={globalForm.payment_countries}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, payment_countries: e.target.value }))}
                      placeholder="ES, FR"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Códigos ISO (ES, FR, MX…). Vacío = pagos reales en todos los países.</p>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-foreground">Verificar móvil (SMS)</span>
                    <p className="text-xs text-muted-foreground">Requiere código OTP al registrarse</p>
                  </div>
                  <Switch
                    checked={globalForm.verify_mobile}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, verify_mobile: v }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-foreground">Verificar email</span>
                    <p className="text-xs text-muted-foreground">Envía enlace de verificación al registrarse</p>
                  </div>
                  <Switch
                    checked={globalForm.verify_email}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, verify_email: v }))}
                  />
                </div>
              </div>

              <Button className="w-full" onClick={updateGlobalConfig} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" /> Guardar configuración global</>}
              </Button>
            </div>
          </TabsContent>

          {/* === NOTIFICATIONS TAB === */}
          <TabsContent value="notifications" className="space-y-4">
            <div className="glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Notificaciones SMS</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Activas</span>
                  <Switch
                    checked={globalForm.notifications_enabled}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, notifications_enabled: v }))}
                  />
                </div>
              </div>

              {globalForm.notifications_enabled && (
                <div className="space-y-3 animate-fade-in-up">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Países con notificaciones activas (vacío = todos)</label>
                    <Input
                      value={globalForm.notification_countries}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, notification_countries: e.target.value }))}
                      placeholder="ES, FR"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Códigos ISO (ES, FR, MX…). Vacío = aplica a todos.</p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Plantilla SMS (texto que recibe el destinatario)</label>
                    <Textarea
                      value={globalForm.notification_sms_template}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, notification_sms_template: e.target.value }))}
                      placeholder="Alguien ha pensado en ti en ysilegustas 💫"
                      rows={3}
                    />
                    <p className="text-xs text-muted-foreground mt-1">El mensaje es anónimo. No se revela quién lo envía.</p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-3 text-xs text-muted-foreground space-y-1">
                    <p>• Solo usuarios registrados pueden ser notificados</p>
                    <p>• Límite: 1 SMS por teléfono al mes (de un mismo emisor)</p>
                    <p>• Capa 1: Máx. notificaciones de A→B (por par emisor-receptor)</p>
                    <p>• Capa 2: Máx. notificaciones globales que B puede recibir (anti-spam)</p>
                    <p>• Cuesta 1 crédito (pick) al remitente</p>
                    <p>• Solo picks activos (no borrados, no matched)</p>
                  </div>

                  <p className="text-xs font-medium text-foreground mt-2">Capa 1: Límite por par (emisor → receptor)</p>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Máx. notificaciones de A a B (de por vida)</label>
                    <Input
                      type="number"
                      min={1}
                      value={globalForm.max_notifications_per_user}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, max_notifications_per_user: parseInt(e.target.value) || 1 }))}
                      placeholder="2"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Máximo de veces que un emisor puede enviar pistas a un mismo destinatario (total, de por vida).</p>
                  </div>

                  <p className="text-xs font-medium text-foreground mt-2">Capa 2: Límite global por receptor (anti-spam)</p>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Máx. notificaciones que un receptor puede recibir al mes (de cualquier emisor)</label>
                    <Input
                      type="number"
                      min={1}
                      value={globalForm.max_notifications_per_recipient_month}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, max_notifications_per_recipient_month: parseInt(e.target.value) || 1 }))}
                      placeholder="5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Máx. notificaciones totales que un receptor puede recibir (de por vida, de cualquier emisor)</label>
                    <Input
                      type="number"
                      min={1}
                      value={globalForm.max_notifications_per_recipient_total}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, max_notifications_per_recipient_total: parseInt(e.target.value) || 1 }))}
                      placeholder="10"
                    />
                  </div>
                </div>
              )}

              <Button className="w-full" onClick={updateGlobalConfig} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" /> Guardar notificaciones</>}
              </Button>
            </div>
          </TabsContent>

          {/* === PROMO TAB === */}
          <TabsContent value="promo" className="space-y-4">
            <div className="glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Modo Promoción</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Activa</span>
                  <Switch
                    checked={globalForm.promo_enabled}
                    onCheckedChange={(v) => setGlobalForm((p) => ({ ...p, promo_enabled: v }))}
                  />
                </div>
              </div>

              {globalForm.promo_enabled && (
                <div className="space-y-3 animate-fade-in-up">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Inicio promo</label>
                    <Input
                      type="datetime-local"
                      value={globalForm.promo_start}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, promo_start: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Fin promo</label>
                    <Input
                      type="datetime-local"
                      value={globalForm.promo_end}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, promo_end: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Override max picks (durante promo)</label>
                    <Input
                      type="number"
                      min={1}
                      value={globalForm.promo_max_picks_override}
                      onChange={(e) => setGlobalForm((p) => ({ ...p, promo_max_picks_override: e.target.value }))}
                      placeholder="ej: 5"
                    />
                  </div>
                </div>
              )}

              <Button className="w-full" onClick={updateGlobalConfig} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" /> Guardar promo</>}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;
