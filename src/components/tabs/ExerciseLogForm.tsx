import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { addExercise, addXP, updateStreak } from "@/lib/supabase-helpers";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";

const intensityCalories: Record<string, number> = {
  light: 4,
  moderate: 7,
  intense: 10,
};

export default function ExerciseLogForm() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  const exerciseTypes = [
    { key: "walking", label: t.log.walking },
    { key: "running", label: t.log.running },
    { key: "cycling", label: t.log.cycling },
    { key: "gym", label: t.log.gym },
    { key: "yoga", label: t.log.yoga },
    { key: "swimming", label: t.log.swimming },
    { key: "other", label: t.log.other },
  ];

  const intensities = [
    { key: "light", label: t.log.light },
    { key: "moderate", label: t.log.moderate },
    { key: "intense", label: t.log.intense },
  ];

  const [exerciseType, setExerciseType] = useState("walking");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState("moderate");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const estimatedCalories = Math.round((parseInt(duration) || 0) * (intensityCalories[intensity] || 7));

  const save = async () => {
    if (!user || !duration) return;
    setSaving(true);
    try {
      await addExercise(user.id, {
        exercise_type: exerciseType,
        duration_minutes: parseInt(duration),
        intensity,
        calories_burned: estimatedCalories,
        notes: notes || undefined,
      });
      await addXP(user.id, 10);
      await updateStreak(user.id);
      setDuration("");
      setNotes("");
      toast({ title: t.log.exerciseLogged, description: t.log.xpEarned });
    } catch {
      toast({ title: t.log.error, description: t.log.failedSaveExercise, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="text-sm font-medium mb-2 block">{t.log.exerciseType}</label>
        <Select value={exerciseType} onValueChange={setExerciseType}>
          <SelectTrigger className="rounded-xl h-12">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {exerciseTypes.map(et => (
              <SelectItem key={et.key} value={et.key}>{et.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Input
        type="number"
        value={duration}
        onChange={e => setDuration(e.target.value)}
        placeholder={t.log.duration}
        className="rounded-xl h-12"
      />

      <div>
        <label className="text-sm font-medium mb-2 block">{t.log.intensity}</label>
        <div className="flex gap-2">
          {intensities.map(i => (
            <button
              key={i.key}
              onClick={() => setIntensity(i.key)}
              className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                intensity === i.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {i.label}
            </button>
          ))}
        </div>
      </div>

      {duration && (
        <div className="text-center text-sm text-muted-foreground">
          🔥 ~{estimatedCalories} kcal
        </div>
      )}

      <Textarea
        value={notes}
        onChange={e => setNotes(e.target.value)}
        placeholder={t.log.anyNotes}
        className="rounded-xl"
      />

      <Button onClick={save} disabled={!duration || saving} className="w-full rounded-xl h-12">
        {saving ? t.log.saving : t.log.saveExercise}
      </Button>
    </div>
  );
}
