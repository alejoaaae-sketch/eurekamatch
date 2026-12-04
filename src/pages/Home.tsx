import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Heart, Plus, User, Sparkles, Loader2, Coins, ArrowLeft, Gift, Copy, Check } from "lucide-react";
import PickCard from "@/components/PickCard";
import SelectionList from "@/components/SelectionList";
import MatchCard from "@/components/MatchCard";
import LanguageSelector from "@/components/LanguageSelector";
import WelcomeCreditsBanner from "@/components/WelcomeCreditsBanner";
import OnboardingWizard from "@/components/OnboardingWizard";
import AgeVerificationGate from "@/components/AgeVerificationGate";
import { useAuth } from "@/hooks/useAuth";
import { usePicks } from "@/hooks/usePicks";
import { useMatches } from "@/hooks/useMatches";
import { usePickBalance } from "@/hooks/usePickBalance";
import { useProfile } from "@/hooks/useProfile";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { appConfig } from "@/config/app.config";
import { useAppConfig } from "@/hooks/useAppConfig";
import { supabase } from "@/integrations/supabase/client";
import { Ban } from "lucide-react";
import { LANDING_EXPERIMENT_ENABLED } from "@/config/landing-experiment";
import { ACTIVE_SELECTION_LIMIT } from "@/lib/selection-rules";

const Home = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { pendingPicks, loading: picksLoading, deletePick } = usePicks();
  const { matches, loading: matchesLoading } = useMatches();
  const { profile } = useProfile();
  const { appEnabled, effectiveMaxPicks, loading: configLoading, referralEnabled } = useAppConfig();
  const { picksRemaining } = usePickBalance();
  const [activeTab, setActiveTab] = useState<"picks" | "matches">("picks");
  const [showAgeGate, setShowAgeGate] = useState(false);
  const [, forceUpdate] = useState(0);
  const [copied, setCopied] = useState(false);
  const [referralCode, setReferralCode] = useState<string>("");

  // Fetch referral code
  useEffect(() => {
    if (!user) return;
    supabase
      .from('profiles')
      .select('referral_code')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.referral_code) setReferralCode(data.referral_code);
      });
  }, [user]);
  
  // Force re-render when language changes
  useEffect(() => {
    if (LANDING_EXPERIMENT_ENABLED && appConfig.appType === 'love') void i18n.changeLanguage('es');
    const handleLanguageChange = () => forceUpdate(n => n + 1);
    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, [i18n]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

   // Age verification gate for sex app
  useEffect(() => {
    if (appConfig.appType === 'sex' && profile && !profile.age_verified) {
      setShowAgeGate(true);
    }
  }, [profile]);

  const handleAgeVerified = async () => {
    if (!user) return;
    await supabase
      .from('profiles')
      .update({ age_verified: true })
      .eq('user_id', user.id);
    setShowAgeGate(false);
  };

  const handleAgeDeclined = () => {
    navigate("/");
  };

  const handleDeletePick = async (pickId: string) => {
    const result = await deletePick(pickId);
    if (result.success) {
      toast.success(t("pick.deleted"));
    } else {
      toast.error(result.error || t("common.error"));
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isLoading = picksLoading || matchesLoading || configLoading;

  if (!configLoading && !appEnabled) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
        <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-6">
          <Ban className="w-10 h-10 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2 text-center">{appConfig.appName}</h2>
        <p className="text-muted-foreground text-center mb-6">{t("common.appDisabled", "Esta aplicación no está disponible en este momento.")}</p>
        <Button onClick={() => navigate("/")} variant="outline">
          {t("common.back")}
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Onboarding wizard for first-time users */}
      <OnboardingWizard />
      {/* Age verification gate for sex app */}
      {showAgeGate && (
        <AgeVerificationGate onVerified={handleAgeVerified} onCancel={handleAgeDeclined} />
      )}
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/")}
              className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div 
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: appConfig.primaryColor }}
            >
              <Heart className="w-4 h-4 text-white" fill="currentColor" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-semibold text-foreground leading-tight">{appConfig.appName}</h1>
              {!(LANDING_EXPERIMENT_ENABLED && appConfig.appType === 'love') && <span 
                className="text-[10px] font-medium uppercase tracking-wider opacity-80"
                style={{ color: appConfig.primaryColor }}
              >
{appConfig.appType === 'love' && '💕 LOVE'}
                {appConfig.appType === 'friends' && '🤝 FRIENDS'}
                {appConfig.appType === 'sex' && '🔥 SEX'}
                {appConfig.appType === 'hobby' && '⚽ HOBBY'}
              </span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/buy-packs")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
            >
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{picksRemaining}</span>
            </button>
            {!(LANDING_EXPERIMENT_ENABLED && appConfig.appType === 'love') && <LanguageSelector />}
            <button 
              onClick={() => navigate("/profile")}
              className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <User className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Welcome banner */}
      {appConfig.appType !== 'love' && <WelcomeCreditsBanner />}

      {/* Tabs */}
      <div className="px-6 pt-6">
        <div className="flex gap-8 border-b border-border/50">
          <button
            onClick={() => setActiveTab("picks")}
            className={`pb-3 text-sm font-medium transition-all ${
              activeTab === "picks" ? "tab-active" : "tab-inactive"
            }`}
          >
            {t("home.picks")}
            {pendingPicks.length > 0 && (
              <span className="ml-2 text-xs bg-secondary px-2 py-0.5 rounded-full">
                {pendingPicks.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("matches")}
            className={`pb-3 text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === "matches" ? "tab-active" : "tab-inactive"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {t("home.matches")}
            {matches.length > 0 && (
              <span className="ml-1 text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                {matches.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 py-6 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : activeTab === "picks" ? (
          <div className="space-y-3">
            {/* Referral share banner */}
            {referralEnabled && referralCode && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/10">
                <Gift className="w-5 h-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">{t("referral.shareHint", "Comparte y gana créditos gratis")}</p>
                  <p className="text-sm font-mono font-medium text-foreground truncate">
                    {`${window.location.origin}/login?ref=${referralCode}`}
                  </p>
                </div>
                <button
                  onClick={() => {
                    const link = `${window.location.origin}/login?ref=${referralCode}`;
                    navigator.clipboard.writeText(link);
                    setCopied(true);
                    toast.success(t("common.copied"));
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="shrink-0 p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
            {appConfig.appType === 'love' ? <SelectionList picks={pendingPicks} onDelete={handleDeletePick} /> : pendingPicks.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 mx-auto mb-5 flex items-center justify-center border border-primary/20">
                  <Heart className="w-10 h-10 text-primary" fill="currentColor" />
                </div>
                <h3 className="text-foreground font-semibold text-base mb-2">
                  {t("home.emptyPicks")}
                </h3>
                <p className="text-muted-foreground/80 text-sm mb-6 max-w-xs mx-auto">
                  {t("home.emptyPicksHint")}
                </p>
                {picksRemaining > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-medium mb-4">
                    <Coins className="w-3.5 h-3.5" />
                    <span>{t("home.emptyPicksFreeBadge")} · {picksRemaining}</span>
                  </div>
                )}
                <div>
                  <Button
                    onClick={() => navigate("/add")}
                    variant="gradient"
                    size="lg"
                    className="w-full max-w-xs"
                  >
                    <Plus className="w-5 h-5" />
                    {t("home.emptyPicksCta")}
                  </Button>
                </div>
              </div>
            ) : (
              pendingPicks.map((pick, index) => (
                <div
                  key={pick.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <PickCard 
                    pick={{
                      id: pick.id,
                      name: pick.picked_name,
                      initial: pick.picked_name.charAt(0).toUpperCase(),
                      addedAt: formatTimeAgo(pick.created_at, t),
                      status: "pending"
                    }}
                    onClick={() => navigate(`/pick/${pick.id}`)}
                    onDelete={() => handleDeletePick(pick.id)}
                  />
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {matches.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-full bg-secondary mx-auto mb-4 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm mb-2">{t("home.emptyMatches")}</p>
                <p className="text-muted-foreground/60 text-xs">
                  {t("home.emptyMatchesHint")}
                </p>
              </div>
            ) : (
              matches.map((match, index) => (
                <div
                  key={match.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                  onClick={() => navigate(`/match/${match.id}`)}
                >
                  <MatchCard 
                    match={{
                      id: match.id,
                      name: match.other_user_name,
                      initial: match.other_user_name.charAt(0).toUpperCase(),
                      addedAt: formatTimeAgo(match.created_at, t)
                    }}
                  />
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* FAB */}
      <div className="fixed bottom-6 right-6">
        <Button
          onClick={() => {
            if (appConfig.appType === 'love' && pendingPicks.length >= ACTIVE_SELECTION_LIMIT) {
              toast.info('Ya tienes 5 elecciones activas. Selecciona la que quieres cambiar o elimina una.');
              setActiveTab('picks');
              return;
            }
            if (appConfig.appType !== 'love' && pendingPicks.length >= effectiveMaxPicks) {
              toast.error(t("pick.limitReached", { count: effectiveMaxPicks }));
              return;
            }
            navigate("/add");
          }}
          size="icon"
          className="w-14 h-14 rounded-full shadow-lg"
          variant="gradient"
        >
          <Plus className="w-6 h-6" />
        </Button>
      </div>
    </div>
  );
};

function formatTimeAgo(dateString: string, t: (key: string) => string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  // Using simple translations - could be enhanced with plural forms
  if (diffMins < 1) return t("time.now") || "Now";
  if (diffMins < 60) return `${diffMins} min`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays === 1) return t("time.yesterday") || "Yesterday";
  if (diffDays < 7) return `${diffDays}d`;
  return `${Math.floor(diffDays / 7)}w`;
}

export default Home;
