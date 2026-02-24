import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { addMeal, addStool, upsertWellness, addXP, updateStreak } from "@/lib/supabase-helpers";
import { useToast } from "@/hooks/use-toast";
import PhotoUpload from "@/components/PhotoUpload";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import ExerciseLogForm from "@/components/tabs/ExerciseLogForm";

const bristolTypes = [
  { type: 1, emoji: "🔴" },
  { type: 2, emoji: "🟠" },
  { type: 3, emoji: "🟡" },
  { type: 4, emoji: "🟢" },
  { type: 5, emoji: "🟡" },
  { type: 6, emoji: "🟠" },
  { type: 7, emoji: "🔴" },
];

const moodEmojis = [
  { value: "terrible", emoji: "😫" },
  { value: "bad", emoji: "😟" },
  { value: "okay", emoji: "😐" },
  { value: "good", emoji: "😊" },
  { value: "great", emoji: "🤩" },
];

export default function LogTab() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const moodLabels: Record<string, string> = {
    terrible: t.moods.terrible,
    bad: t.moods.bad,
    okay: t.moods.okay,
    good: t.moods.good,
    great: t.moods.great,
  };

  const mealTypes = [
    { key: "breakfast", label: t.log.breakfast },
    { key: "lunch", label: t.log.lunch },
    { key: "dinner", label: t.log.dinner },
    { key: "snack", label: t.log.snack },
  ];

  const symptomChips = [
    { key: "Bloating", label: t.log.bloating },
    { key: "Gas", label: t.log.gas },
    { key: "Cramps", label: t.log.cramps },
    { key: "Nausea", label: t.log.nausea },
    { key: "Heartburn", label: t.log.heartburn },
    { key: "Constipation", label: t.log.constipation },
    { key: "Diarrhea", label: t.log.diarrhea },
  ];

  const [mealType, setMealType] = useState("breakfast");
  const [foodName, setFoodName] = useState("");
  const [calories, setCalories] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nutritionData, setNutritionData] = useState<any>(null);
  const [gutHealthNote, setGutHealthNote] = useState("");

  const [bristolType, setBristolType] = useState(4);
  const [stoolTime, setStoolTime] = useState(new Date().toTimeString().slice(0, 5));
  const [stoolSymptoms, setStoolSymptoms] = useState<string[]>([]);
  const [stoolNotes, setStoolNotes] = useState("");
  const [mealPhotoUrl, setMealPhotoUrl] = useState("");
  const [stoolPhotoUrl, setStoolPhotoUrl] = useState("");

  const [mood, setMood] = useState("okay");
  const [water, setWater] = useState(4);

  const saveMeal = async () => {
    if (!foodName.trim() || !user) return;
    setSaving(true);
    const cal = nutritionData?.total?.calories || parseInt(calories) || 200;
    const carbs = nutritionData?.total?.carbs || Math.round(cal * 0.4 / 4);
    const protein = nutritionData?.total?.protein || Math.round(cal * 0.3 / 4);
    const fat = nutritionData?.total?.fat || Math.round(cal * 0.3 / 9);
    const fiber = nutritionData?.total?.fiber || Math.round(Math.random() * 5 + 2);
    try {
      await addMeal(user.id, {
        meal_type: mealType,
        food_items: nutritionData?.foods || [{ name: foodName, calories: cal }],
        calories: cal,
        carbs, protein, fat, fiber,
        photo_url: mealPhotoUrl || undefined,
      });
      await addXP(user.id, 10);
      await updateStreak(user.id);
      setFoodName("");
      setCalories("");
      setMealPhotoUrl("");
      setNutritionData(null);
      setGutHealthNote("");
      toast({ title: t.log.mealLogged, description: t.log.xpEarned });
    } catch (err) {
      toast({ title: t.log.error, description: t.log.failedSaveMeal, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const analyzeWithAI = async () => {
    if (!foodName.trim() && !mealPhotoUrl) return;
    setAnalyzing(true);
    setGutHealthNote("");
    setNutritionData(null);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-meal", {
        body: { food_name: foodName.trim(), photo_url: mealPhotoUrl || undefined },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setNutritionData(data);
      setCalories(String(data.total?.calories || ""));
      setGutHealthNote(data.gut_health_note || "");
    } catch (err: any) {
      toast({ title: t.log.analysisFailed, description: t.log.couldNotAnalyze, variant: "destructive" });
    } finally {
      setAnalyzing(false);
    }
  };

  const saveStool = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await addStool(user.id, { bristol_type: bristolType, symptoms: stoolSymptoms, notes: stoolNotes || undefined, photo_url: stoolPhotoUrl || undefined });
      await addXP(user.id, 10);
      await updateStreak(user.id);
      setStoolNotes("");
      setStoolSymptoms([]);
      setStoolPhotoUrl("");
      toast({ title: t.log.stoolLogged, description: t.log.xpEarned });
    } catch (err) {
      toast({ title: t.log.error, description: t.log.failedSaveStool, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveWellness = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      await upsertWellness(user.id, { mood, water_cups: water, gut_score: 0, date: today });
      await addXP(user.id, 5);
      await updateStreak(user.id);
      toast({ title: t.log.wellnessLogged, description: t.log.xp5Earned });
    } catch (err) {
      toast({ title: t.log.error, description: t.log.failedSaveWellness, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h2 className="text-2xl font-bold mb-4">📝 {t.log.title}</h2>
      <Tabs defaultValue="meal">
        <TabsList className="w-full rounded-xl">
          <TabsTrigger value="meal" className="flex-1 rounded-lg">🍽️ {t.log.meal}</TabsTrigger>
          <TabsTrigger value="stool" className="flex-1 rounded-lg">🚽 {t.log.stool}</TabsTrigger>
          <TabsTrigger value="exercise" className="flex-1 rounded-lg">🏋️ {t.log.exercise}</TabsTrigger>
          <TabsTrigger value="wellness" className="flex-1 rounded-lg">💆 {t.log.wellness}</TabsTrigger>
        </TabsList>

        <TabsContent value="meal" className="space-y-4 mt-4">
          <div className="flex gap-2">
            {mealTypes.map(mt => (
              <button
                key={mt.key}
                onClick={() => setMealType(mt.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  mealType === mt.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {mt.label}
              </button>
            ))}
          </div>

          <PhotoUpload userId={user!.id} bucket="meal-photos" onUploaded={setMealPhotoUrl} />

          <Input value={foodName} onChange={e => setFoodName(e.target.value)} placeholder={t.log.whatDidYouEat} className="rounded-xl h-12" />

          <Button onClick={analyzeWithAI} disabled={(!foodName.trim() && !mealPhotoUrl) || analyzing} variant="secondary" className="w-full rounded-xl">
            {analyzing ? <span className="flex items-center gap-2"><span className="animate-spin">🔄</span> {t.log.analyzingAI}</span> : `🤖 ${t.log.analyzeWithAI}`}
          </Button>

          {nutritionData && (
            <Card className="animate-scale-in">
              <CardContent className="p-4 space-y-2">
                <h4 className="font-semibold text-sm">{t.log.aiNutritionAnalysis}</h4>
                {nutritionData.foods?.map((f: any, i: number) => (
                  <div key={i} className="text-xs text-muted-foreground">{f.name}: {f.calories} kcal</div>
                ))}
                <div className="grid grid-cols-2 gap-2 text-sm pt-1 border-t border-border">
                  <div>🔥 {t.log.calories}: <strong>{nutritionData.total?.calories} kcal</strong></div>
                  <div>🍞 {t.home.carbs}: <strong>{nutritionData.total?.carbs}g</strong></div>
                  <div>🥩 {t.home.protein}: <strong>{nutritionData.total?.protein}g</strong></div>
                  <div>🧈 {t.home.fat}: <strong>{nutritionData.total?.fat}g</strong></div>
                  <div>🌾 {t.home.fiber}: <strong>{nutritionData.total?.fiber}g</strong></div>
                </div>
                {gutHealthNote && (
                  <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-2 mt-1">💡 {gutHealthNote}</p>
                )}
              </CardContent>
            </Card>
          )}

          {!nutritionData && calories && (
            <Card className="animate-scale-in">
              <CardContent className="p-4 space-y-2">
                <h4 className="font-semibold text-sm">{t.log.estimatedNutrition}</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>🔥 {t.log.calories}: <strong>{calories} kcal</strong></div>
                  <div>🍞 {t.home.carbs}: <strong>{Math.round(parseInt(calories) * 0.4 / 4)}g</strong></div>
                  <div>🥩 {t.home.protein}: <strong>{Math.round(parseInt(calories) * 0.3 / 4)}g</strong></div>
                  <div>🧈 {t.home.fat}: <strong>{Math.round(parseInt(calories) * 0.3 / 9)}g</strong></div>
                </div>
              </CardContent>
            </Card>
          )}

          <Button onClick={saveMeal} disabled={!foodName.trim() || saving} className="w-full rounded-xl h-12">
            {saving ? t.log.saving : t.log.saveMeal}
          </Button>
        </TabsContent>

        <TabsContent value="stool" className="space-y-4 mt-4">
          <h3 className="font-semibold">{t.log.bristolScale}</h3>
          <div className="grid grid-cols-7 gap-1">
            {bristolTypes.map(b => (
              <button
                key={b.type}
                onClick={() => setBristolType(b.type)}
                className={`flex flex-col items-center p-2 rounded-xl transition-all text-xs ${
                  bristolType === b.type ? "ring-2 ring-primary bg-primary/10" : b.type === 4 ? "bg-gut-green/10" : ""
                }`}
              >
                <span className="text-xl">{b.emoji}</span>
                <span className="font-bold">{b.type}</span>
              </button>
            ))}
          </div>
          {bristolType === 4 && <p className="text-xs text-gut-green text-center font-medium">{t.log.type4Ideal}</p>}

          <Input type="time" value={stoolTime} onChange={e => setStoolTime(e.target.value)} className="rounded-xl h-12" />

          <div>
            <h4 className="text-sm font-medium mb-2">{t.log.symptoms}</h4>
            <div className="flex flex-wrap gap-2">
              {symptomChips.map(s => (
                <button
                  key={s.key}
                  onClick={() => setStoolSymptoms(prev => prev.includes(s.key) ? prev.filter(x => x !== s.key) : [...prev, s.key])}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                    stoolSymptoms.includes(s.key) ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <Textarea value={stoolNotes} onChange={e => setStoolNotes(e.target.value)} placeholder={t.log.anyNotes} className="rounded-xl" />

          <PhotoUpload userId={user!.id} bucket="stool-photos" onUploaded={setStoolPhotoUrl} optional />

          <Button onClick={saveStool} disabled={saving} className="w-full rounded-xl h-12">
            {saving ? t.log.saving : t.log.saveStoolLog}
          </Button>
        </TabsContent>

        <TabsContent value="exercise" className="space-y-4 mt-4">
          <ExerciseLogForm />
        </TabsContent>

        <TabsContent value="wellness" className="space-y-6 mt-4">
          <div className="text-center">
            <h3 className="font-semibold mb-3">{t.log.howFeeling}</h3>
            <div className="flex justify-center gap-4">
              {moodEmojis.map(m => (
                <button
                  key={m.value}
                  onClick={() => setMood(m.value)}
                  className={`flex flex-col items-center gap-1 transition-transform ${mood === m.value ? "scale-125" : "opacity-50"}`}
                >
                  <span className="text-3xl">{m.emoji}</span>
                  <span className="text-[10px]">{moodLabels[m.value]}</span>
                </button>
              ))}
            </div>
          </div>

          <Card>
            <CardContent className="p-5">
              <h3 className="font-semibold mb-3 text-center">💧 {t.log.waterIntake}</h3>
              <div className="flex items-center justify-center gap-6">
                <Button variant="outline" size="icon" className="rounded-full h-10 w-10" onClick={() => setWater(Math.max(0, water - 1))}>-</Button>
                <div className="text-center">
                  <span className="text-3xl font-bold text-primary">{water}</span>
                  <p className="text-xs text-muted-foreground">{t.log.glasses}</p>
                </div>
                <Button variant="outline" size="icon" className="rounded-full h-10 w-10" onClick={() => setWater(water + 1)}>+</Button>
              </div>
            </CardContent>
          </Card>

          <Button onClick={saveWellness} disabled={saving} className="w-full rounded-xl h-12">
            {saving ? t.log.saving : t.log.saveWellness}
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}
