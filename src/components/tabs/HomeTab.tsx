import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { getProfile, getMeals, computeGutScore, getExercises } from "@/lib/supabase-helpers";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";

interface Props {
  onNavigate: (tab: string) => void;
}

export default function HomeTab({ onNavigate }: Props) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [gutScore, setGutScore] = useState(72);
  const [todayNutrition, setTodayNutrition] = useState({ calories: 0, carbs: 0, protein: 0, fat: 0, fiber: 0 });
  const [todayActivity, setTodayActivity] = useState({ calories: 0, minutes: 0, workouts: 0 });
  const [loading, setLoading] = useState(true);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [p, meals, score, exercises] = await Promise.all([
        getProfile(user.id),
        getMeals(user.id),
        computeGutScore(user.id),
        getExercises(user.id),
      ]);
      setProfile(p);
      setGutScore(score);

      const today = new Date().toISOString().split("T")[0];
      const todayMeals = meals.filter((m: any) => m.logged_at?.startsWith(today));
      setTodayNutrition({
        calories: todayMeals.reduce((s: number, m: any) => s + (m.calories || 0), 0),
        carbs: todayMeals.reduce((s: number, m: any) => s + (m.carbs || 0), 0),
        protein: todayMeals.reduce((s: number, m: any) => s + (m.protein || 0), 0),
        fat: todayMeals.reduce((s: number, m: any) => s + (m.fat || 0), 0),
        fiber: todayMeals.reduce((s: number, m: any) => s + (m.fiber || 0), 0),
      });

      const todayExercises = exercises.filter((e: any) => e.logged_at?.startsWith(today));
      setTodayActivity({
        calories: todayExercises.reduce((s: number, e: any) => s + (e.calories_burned || 0), 0),
        minutes: todayExercises.reduce((s: number, e: any) => s + (e.duration_minutes || 0), 0),
        workouts: todayExercises.length,
      });
      setLoading(false);

      const cacheKey = `gutbuddy_insight_${today}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setAiInsight(cached);
      } else {
        fetchInsight(cacheKey);
      }
    };
    load();
  }, [user]);

  const fetchInsight = async (cacheKey: string) => {
    setInsightLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("daily-insight");
      if (error) throw error;
      const insight = data?.insight || "Stay hydrated and eat more fiber today! 💧🥦";
      setAiInsight(insight);
      localStorage.setItem(cacheKey, insight);
    } catch (err) {
      console.error("Insight error:", err);
      setAiInsight("Stay hydrated and eat more fiber today! 💧🥦");
    } finally {
      setInsightLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="text-4xl animate-pulse">🌱</div></div>;
  }

  const scoreColor = gutScore >= 75 ? "text-gut-green" : gutScore >= 50 ? "text-gut-yellow" : "text-gut-red";
  const ringColor = gutScore >= 75 ? "stroke-gut-green" : gutScore >= 50 ? "stroke-gut-yellow" : "stroke-gut-red";
  const streak = profile?.streak || 0;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="bg-primary rounded-2xl p-6 text-primary-foreground">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">👋 {t.home.greeting} {profile?.nickname || "there"}!</h1>
            <p className="text-primary-foreground/80 text-sm mt-1">{t.home.subtitle}</p>
          </div>
          {streak > 0 && (
            <div className="bg-primary-foreground/20 rounded-xl px-3 py-2 text-center">
              <div className="text-lg">🔥</div>
              <div className="text-xs font-bold">{streak} {streak > 1 ? t.home.daysStreak : t.home.dayStreak}</div>
            </div>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-6 flex items-center gap-6">
          <div className="relative w-24 h-24 flex-shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <circle cx="50" cy="50" r="42" fill="none" className={ringColor} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${gutScore * 2.64} 264`} />
            </svg>
            <div className={`absolute inset-0 flex flex-col items-center justify-center ${scoreColor}`}>
              <span className="text-2xl font-bold">{gutScore}</span>
              <span className="text-[10px] text-muted-foreground">{t.home.gutScore}</span>
            </div>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-foreground mb-1">
              {gutScore >= 75 ? t.home.greatJob : gutScore >= 50 ? t.home.gettingThere : t.home.letsImprove}
            </h3>
            <p className="text-sm text-muted-foreground">
              {gutScore >= 75 ? t.home.gutExcellent : gutScore >= 50 ? t.home.fewTweaks : t.home.focusHydration}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gut-mint/20 border-gut-mint/30">
        <CardContent className="p-4">
          <div className="flex gap-3">
            <span className="text-2xl">{insightLoading ? <span className="animate-pulse">🤖</span> : "🤖"}</span>
            <div>
              <h4 className="font-semibold text-sm mb-1">{t.home.aiRecommendation}</h4>
              <p className="text-sm text-muted-foreground">
                {insightLoading ? t.home.insightLoading : aiInsight}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{t.home.todaysNutrition}</h3>
            <span className="text-lg font-bold text-primary">{todayNutrition.calories} kcal</span>
          </div>
          {[
            { label: t.home.carbs, value: todayNutrition.carbs, max: 250, unit: "g" },
            { label: t.home.protein, value: todayNutrition.protein, max: 100, unit: "g" },
            { label: t.home.fat, value: todayNutrition.fat, max: 65, unit: "g" },
            { label: t.home.fiber, value: todayNutrition.fiber, max: 30, unit: "g" },
          ].map(n => (
            <div key={n.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{n.label}</span>
                <span className="font-medium">{Math.round(n.value)}{n.unit} / {n.max}{n.unit}</span>
              </div>
              <Progress value={Math.min(100, (n.value / n.max) * 100)} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">🏃 {t.home.todaysActivity}</h3>
          {todayActivity.workouts > 0 ? (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-xl font-bold text-primary">{todayActivity.minutes}</div>
                <div className="text-xs text-muted-foreground">{t.home.exerciseMinutes}</div>
              </div>
              <div>
                <div className="text-xl font-bold text-primary">{todayActivity.calories}</div>
                <div className="text-xs text-muted-foreground">{t.home.activeCalories}</div>
              </div>
              <div>
                <div className="text-xl font-bold text-primary">{todayActivity.workouts}</div>
                <div className="text-xs text-muted-foreground">{t.home.workouts}</div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center">{t.home.noExercise}</p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Button onClick={() => onNavigate("log")} variant="outline" className="h-20 rounded-2xl flex flex-col gap-1 text-base border-2 hover:border-primary">
          <span className="text-2xl">📷</span>
          <span className="text-sm font-medium">{t.home.logMeal}</span>
        </Button>
        <Button onClick={() => onNavigate("log")} variant="outline" className="h-20 rounded-2xl flex flex-col gap-1 text-base border-2 hover:border-primary">
          <span className="text-2xl">🚽</span>
          <span className="text-sm font-medium">{t.home.quickStoolLog}</span>
        </Button>
      </div>
    </div>
  );
}
