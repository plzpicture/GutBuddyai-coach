import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { getProfile, upsertProfile } from "@/lib/supabase-helpers";
import { Bell, Globe, Moon, Download, Shield, HelpCircle, LogOut, Smartphone } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import type { Lang } from "@/lib/i18n";

export default function ProfileTab() {
  const { user, signOut } = useAuth();
  const { t, lang, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLangPicker, setShowLangPicker] = useState(false);

  const levels = [
    { level: 1, title: t.levels.seedling, emoji: "🌱", xpNeeded: 0 },
    { level: 2, title: t.levels.sprout, emoji: "🌿", xpNeeded: 50 },
    { level: 3, title: t.levels.bloomer, emoji: "🌸", xpNeeded: 150 },
    { level: 4, title: t.levels.guardian, emoji: "🛡️", xpNeeded: 300 },
    { level: 5, title: t.levels.gutMaster, emoji: "👑", xpNeeded: 500 },
  ];

  const allBadges = [
    { id: "first_meal", label: t.profile.firstMeal, emoji: "🍽️", desc: t.profile.logFirstMeal },
    { id: "week_streak", label: t.profile.weekStreak, emoji: "🔥", desc: t.profile.log7Days },
    { id: "hydrated", label: t.profile.hydrated, emoji: "💧", desc: t.profile.drink8 },
    { id: "explorer", label: t.profile.explorer, emoji: "🗺️", desc: t.profile.tryAllLogs },
    { id: "gut_guru", label: t.profile.gutGuru, emoji: "🧠", desc: t.profile.reachLevel3 },
    { id: "champion", label: t.profile.champion, emoji: "🏆", desc: t.profile.score90 },
  ];

  const settingsItems = [
    { icon: Bell, label: t.profile.notifications, key: "notifications" },
    { icon: Globe, label: t.profile.language, key: "language" },
    { icon: Moon, label: t.profile.darkMode, key: "darkmode" },
    { icon: Download, label: t.profile.exportData, key: "export" },
    { icon: Shield, label: t.profile.privacy, key: "privacy" },
    { icon: HelpCircle, label: t.profile.helpSupport, key: "help" },
    { icon: LogOut, label: t.profile.logOut, key: "logout" },
  ];

  useEffect(() => {
    if (!user) return;
    getProfile(user.id).then((p) => {
      setProfile(p);
      setLoading(false);
    });
  }, [user]);

  if (loading || !profile) {
    return <div className="flex justify-center py-12"><div className="text-4xl animate-pulse">👤</div></div>;
  }

  const currentLevel = levels.find(l => l.level === (profile.level || 1)) || levels[0];
  const nextLevel = levels.find(l => l.level === (profile.level || 1) + 1);
  const xpProgress = nextLevel
    ? (((profile.xp || 0) - currentLevel.xpNeeded) / (nextLevel.xpNeeded - currentLevel.xpNeeded)) * 100
    : 100;

  const handleAction = async (key: string) => {
    if (key === "logout") {
      await signOut();
    } else if (key === "language") {
      setShowLangPicker(!showLangPicker);
    }
  };

  const handleLanguageChange = (newLang: Lang) => {
    setLanguage(newLang);
    setShowLangPicker(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <Card className="overflow-hidden">
        <div className="bg-primary h-16" />
        <CardContent className="p-5 -mt-8">
          <div className="flex items-end gap-4">
            <div className="w-16 h-16 rounded-2xl bg-card border-4 border-card flex items-center justify-center text-3xl shadow-md">
              {profile.gender === "Male" ? "🙋‍♂️" : profile.gender === "Female" ? "🙋‍♀️" : "🧑"}
            </div>
            <div className="flex-1 pt-6">
              <h2 className="text-xl font-bold">{profile.nickname || "User"}</h2>
              <p className="text-sm text-muted-foreground">{profile.goal}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{currentLevel.emoji}</span>
              <div>
                <h3 className="font-semibold">Lv.{currentLevel.level} {currentLevel.title}</h3>
                <p className="text-xs text-muted-foreground">{profile.xp || 0} {t.profile.xpTotal}</p>
              </div>
            </div>
            {nextLevel && (
              <Badge variant="secondary" className="rounded-lg">
                {nextLevel.xpNeeded - (profile.xp || 0)} {t.profile.xpToNext}
              </Badge>
            )}
          </div>
          <Progress value={xpProgress} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{currentLevel.title}</span>
            <span>{nextLevel?.title || t.profile.maxLevel}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">🏅 {t.profile.badges}</h3>
          <div className="grid grid-cols-3 gap-3">
            {allBadges.map(b => (
              <div
                key={b.id}
                className="text-center p-3 rounded-xl transition-all bg-muted/50 opacity-50 grayscale"
              >
                <div className="text-2xl mb-1">{b.emoji}</div>
                <div className="text-[10px] font-medium">{b.label}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">📱 {t.profile.connectedApps}</h3>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
            <Smartphone className="w-8 h-8 text-muted-foreground" />
            <div className="flex-1">
              <div className="font-medium text-sm">{t.profile.appleHealth}</div>
              <div className="text-xs text-muted-foreground">{t.profile.appleHealthDesc}</div>
            </div>
            <Badge variant="secondary" className="rounded-lg text-[10px]">
              {t.profile.comingSoon}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-2">
          {settingsItems.map((item) => (
            <div key={item.key}>
              <button
                onClick={() => handleAction(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/50 rounded-lg ${
                  item.key === "logout" ? "text-destructive" : "text-foreground"
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.key === "language" && (
                  <span className="text-xs text-muted-foreground">{lang === "en" ? "English" : "한국어"}</span>
                )}
              </button>
              {item.key === "language" && showLangPicker && (
                <div className="px-4 pb-2 flex gap-2">
                  <button
                    onClick={() => handleLanguageChange("en")}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                      lang === "en" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    🇺🇸 English
                  </button>
                  <button
                    onClick={() => handleLanguageChange("ko")}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                      lang === "ko" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    🇰🇷 한국어
                  </button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
