import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { getStools, getWellness, getMeals, getExercises } from "@/lib/supabase-helpers";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from "recharts";
import PhotoViewer from "@/components/PhotoViewer";
import { useLanguage } from "@/hooks/useLanguage";

export default function InsightsTab() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [weekData, setWeekData] = useState<any[]>([]);
  const [meals, setMeals] = useState<any[]>([]);
  const [stools, setStools] = useState<any[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [s, w, m, ex] = await Promise.all([getStools(user.id), getWellness(user.id), getMeals(user.id), getExercises(user.id)]);
      setStools(s);
      setMeals(m);
      setExercises(ex);

      const today = new Date();
      const wd = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() - (6 - i));
        const date = d.toISOString().split("T")[0];
        const dayStool = s.find((st: any) => st.logged_at?.startsWith(date));
        const dayWellness = w.find((wl: any) => wl.date === date);
        let score = 50;
        if (dayStool) {
          if (dayStool.bristol_type === 4) score += 25;
          else if (dayStool.bristol_type === 3 || dayStool.bristol_type === 5) score += 15;
          if (!dayStool.symptoms || dayStool.symptoms.length === 0) score += 10;
        }
        if (dayWellness) {
          const moodScores: Record<string, number> = { terrible: 1, bad: 2, okay: 3, good: 4, great: 5 };
          score += (moodScores[dayWellness.mood] || 3) * 3;
        }
        score = Math.min(100, score);
        const label = d.toLocaleDateString("en", { weekday: "short" });
        const emoji = score >= 75 ? "😊" : score >= 50 ? "😐" : "😟";
        return { date, label, score, emoji };
      });
      setWeekData(wd);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="text-4xl animate-pulse">📊</div></div>;
  }

  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const startDay = monthStart.getDay();
  const loggedDates = new Set([
    ...stools.map((s: any) => s.logged_at?.split("T")[0]),
    ...meals.map((m: any) => m.logged_at?.split("T")[0]),
  ]);

  const goodDays = weekData.filter(d => d.score >= 75).length;
  const okayDays = weekData.filter(d => d.score >= 50 && d.score < 75).length;
  const badDays = weekData.filter(d => d.score < 50).length;

  const triggerFoods = [
    { food: "Dairy", pct: 72 },
    { food: "Spicy food", pct: 58 },
    { food: "Gluten", pct: 45 },
    { food: "Caffeine", pct: 35 },
  ];

  const getBarColor = (score: number) => {
    if (score >= 75) return "hsl(var(--gut-green))";
    if (score >= 50) return "hsl(var(--gut-yellow))";
    return "hsl(var(--gut-red))";
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <h2 className="text-2xl font-bold">📊 {t.insights.title}</h2>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">{t.insights.weeklyGutScore}</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekData}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} hide />
                <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                  {weekData.map((entry, i) => (
                    <Cell key={i} fill={getBarColor(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-xs mt-1">
            {weekData.map((d, i) => (
              <span key={i} className="text-center flex-1">{d.emoji}</span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">
            {today.toLocaleDateString("en", { month: "long", year: "numeric" })}
          </h3>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
              <div key={d} className="text-muted-foreground font-medium py-1">{d}</div>
            ))}
            {Array.from({ length: startDay }).map((_, i) => <div key={`e-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const logged = loggedDates.has(dateStr);
              const isToday = day === today.getDate();
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(logged ? dateStr : null)}
                  className={`aspect-square rounded-lg flex items-center justify-center text-xs relative transition-all ${
                    isToday ? "font-bold ring-1 ring-primary" : ""
                  } ${selectedDay === dateStr ? "bg-primary text-primary-foreground" : ""}`}
                >
                  {day}
                  {logged && <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-gut-green" />}
                </button>
              );
            })}
          </div>
          {selectedDay && (
            <Card className="mt-3 animate-scale-in bg-muted/50">
              <CardContent className="p-3 text-sm space-y-2">
                <p className="font-medium">{selectedDay}</p>
                <p className="text-muted-foreground">
                  {meals.filter((m: any) => m.logged_at?.startsWith(selectedDay)).length} {t.insights.meals},{" "}
                  {stools.filter((s: any) => s.logged_at?.startsWith(selectedDay)).length} {t.insights.stoolLogs}
                </p>
                <div className="flex gap-2 flex-wrap">
                  {meals
                    .filter((m: any) => m.logged_at?.startsWith(selectedDay) && m.photo_url)
                    .map((m: any) => (
                      <PhotoViewer key={m.id} src={m.photo_url} alt="Meal photo" />
                    ))}
                  {stools
                    .filter((s: any) => s.logged_at?.startsWith(selectedDay) && s.photo_url)
                    .map((s: any) => (
                      <PhotoViewer key={s.id} src={s.photo_url} alt="Stool photo" />
                    ))}
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 space-y-3">
          <h3 className="font-semibold">{t.insights.weeklySummary}</h3>
          {[
            { label: t.insights.goodDays, count: goodDays, total: 7, color: "bg-gut-green" },
            { label: t.insights.okayDays, count: okayDays, total: 7, color: "bg-gut-yellow" },
            { label: t.insights.badDays, count: badDays, total: 7, color: "bg-gut-red" },
          ].map(r => (
            <div key={r.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>{r.label}</span>
                <span className="font-medium">{r.count}/{r.total}</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${r.color}`} style={{ width: `${(r.count / r.total) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="text-sm text-muted-foreground mt-2">
            {goodDays >= 4 ? t.insights.greatWeek : t.insights.roomForImprovement}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3">{t.insights.triggerFoods}</h3>
          <div className="space-y-3">
            {triggerFoods.map(f => (
              <div key={f.food} className="flex items-center justify-between">
                <span className="text-sm">{f.food}</span>
                <Badge variant={f.pct > 60 ? "destructive" : "secondary"} className="rounded-lg">
                  {f.pct}% {t.insights.correlation}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {(() => {
        const exerciseDates = new Set(exercises.map((e: any) => e.logged_at?.split("T")[0]));
        const exerciseDayScores = weekData.filter(d => exerciseDates.has(d.date)).map(d => d.score);
        const restDayScores = weekData.filter(d => !exerciseDates.has(d.date)).map(d => d.score);
        const avgExercise = exerciseDayScores.length ? Math.round(exerciseDayScores.reduce((a, b) => a + b, 0) / exerciseDayScores.length) : null;
        const avgRest = restDayScores.length ? Math.round(restDayScores.reduce((a, b) => a + b, 0) / restDayScores.length) : null;

        return (
          <Card>
            <CardContent className="p-5">
              <h3 className="font-semibold mb-3">{t.insights.exerciseGut}</h3>
              {avgExercise !== null ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{t.insights.exerciseDaysAvg}</span>
                    <span className="font-bold text-primary">{avgExercise}</span>
                  </div>
                  {avgRest !== null && (
                    <div className="flex justify-between text-sm">
                      <span>{t.insights.restDaysAvg}</span>
                      <span className="font-bold text-muted-foreground">{avgRest}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t.insights.noExerciseData}</p>
              )}
            </CardContent>
          </Card>
        );
      })()}

      <Button variant="outline" className="w-full rounded-xl h-12 border-2">
        {t.insights.generateDoctorReport}
      </Button>
    </div>
  );
}
