import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { upsertProfile } from "@/lib/supabase-helpers";
import { useLanguage } from "@/hooks/useLanguage";
import type { Lang } from "@/lib/i18n";

const STEPS = 9; // added language step as step 0

interface Props {
  onComplete: () => void;
}

export default function Onboarding({ onComplete }: Props) {
  const { user } = useAuth();
  const { t, lang, setLanguage } = useLanguage();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [goal, setGoal] = useState("");
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [frequency, setFrequency] = useState("");
  const [reminderTime, setReminderTime] = useState("20:00");
  const [saving, setSaving] = useState(false);

  const genderOptions = [
    { label: t.onboarding.male, emoji: "🙋‍♂️", value: "Male" },
    { label: t.onboarding.female, emoji: "🙋‍♀️", value: "Female" },
    { label: t.onboarding.nonBinary, emoji: "🧑", value: "Non-binary" },
    { label: t.onboarding.preferNotSay, emoji: "🤐", value: "Prefer not to say" },
  ];

  const goals = [t.onboarding.reduceBloating, t.onboarding.improveDigestion, t.onboarding.findTriggers, t.onboarding.betterGutHealth];
  const symptomOptions = [t.log.bloating, t.log.gas, t.log.constipation, t.log.diarrhea, t.log.heartburn, t.log.cramps, t.log.nausea, "Fatigue"];
  const frequencyOptions = [t.onboarding.lessThanOnce, t.onboarding.onceADay, t.onboarding.twoThreeTimes, t.onboarding.moreThanThree];

  const progress = ((step + 1) / STEPS) * 100;
  const canNext = (() => {
    switch (step) {
      case 0: return true; // language
      case 1: return true; // welcome
      case 2: return name.trim().length > 0;
      case 3: return gender.length > 0;
      case 4: return goal.length > 0;
      case 5: return symptoms.length > 0;
      case 6: return frequency.length > 0;
      case 7: return true; // reminder
      case 8: return true; // summary
      default: return false;
    }
  })();

  const handleNext = async () => {
    if (step < STEPS - 1) {
      setStep(step + 1);
    } else {
      if (!user) return;
      setSaving(true);
      try {
        await upsertProfile(user.id, {
          nickname: name,
          gender,
          goal,
          symptoms,
          bowel_frequency: frequency,
          reminder_time: reminderTime,
          onboarding_complete: true,
          language: lang,
          xp: 0,
          level: 1,
          streak: 0,
        });
        onComplete();
      } catch (err) {
        console.error("Failed to save profile:", err);
      } finally {
        setSaving(false);
      }
    }
  };

  const handleLanguageSelect = (newLang: Lang) => {
    setLanguage(newLang);
  };

  const toggleSymptom = (s: string) => {
    setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        {step > 1 && step < 8 && (
          <div className="mb-6 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <button onClick={() => setStep(step - 1)} className="text-muted-foreground text-sm">{t.onboarding.back}</button>
              <span className="text-xs text-muted-foreground">{step + 1} / {STEPS}</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        <div className="animate-fade-in" key={step}>
          {step === 0 && (
            <div className="text-center space-y-8 py-12">
              <div className="text-5xl">🌍</div>
              <h2 className="text-2xl font-bold">{t.onboarding.chooseLanguage}</h2>
              <div className="grid grid-cols-2 gap-4">
                <Card
                  onClick={() => handleLanguageSelect("en")}
                  className={`p-6 cursor-pointer transition-all hover:shadow-md text-center ${
                    lang === "en" ? "ring-2 ring-primary bg-primary/10" : ""
                  }`}
                >
                  <div className="text-4xl mb-2">🇺🇸</div>
                  <div className="font-medium">English</div>
                </Card>
                <Card
                  onClick={() => handleLanguageSelect("ko")}
                  className={`p-6 cursor-pointer transition-all hover:shadow-md text-center ${
                    lang === "ko" ? "ring-2 ring-primary bg-primary/10" : ""
                  }`}
                >
                  <div className="text-4xl mb-2">🇰🇷</div>
                  <div className="font-medium">한국어</div>
                </Card>
              </div>
              <Button onClick={handleNext} size="lg" className="rounded-2xl px-10 text-lg">
                {t.onboarding.continue}
              </Button>
            </div>
          )}

          {step === 1 && (
            <div className="text-center space-y-6 py-12">
              <div className="text-7xl">🌱</div>
              <h1 className="text-3xl font-bold text-foreground">{t.onboarding.appName}</h1>
              <p className="text-muted-foreground text-lg">{t.onboarding.tagline}</p>
              <Button onClick={handleNext} size="lg" className="rounded-2xl px-10 text-lg">
                {t.onboarding.getStarted}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 text-center">
              <div className="text-5xl">👋</div>
              <h2 className="text-2xl font-bold">{t.onboarding.whatsYourName}</h2>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={t.onboarding.enterName}
                className="text-center text-lg rounded-xl h-14"
                autoFocus
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 text-center">
              <h2 className="text-2xl font-bold">{t.onboarding.howIdentify}</h2>
              <div className="grid grid-cols-2 gap-3">
                {genderOptions.map(g => (
                  <Card
                    key={g.value}
                    onClick={() => setGender(g.value)}
                    className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                      gender === g.value ? "ring-2 ring-primary bg-primary/10" : ""
                    }`}
                  >
                    <div className="text-3xl mb-1">{g.emoji}</div>
                    <div className="text-sm font-medium">{g.label}</div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 text-center">
              <div className="text-5xl">🎯</div>
              <h2 className="text-2xl font-bold">{t.onboarding.mainGoal}</h2>
              <div className="space-y-3">
                {goals.map(g => (
                  <Card
                    key={g}
                    onClick={() => setGoal(g)}
                    className={`p-4 cursor-pointer transition-all hover:shadow-md text-left ${
                      goal === g ? "ring-2 ring-primary bg-primary/10" : ""
                    }`}
                  >
                    <span className="font-medium">{g}</span>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6 text-center">
              <div className="text-5xl">😣</div>
              <h2 className="text-2xl font-bold">{t.onboarding.currentSymptoms}</h2>
              <p className="text-sm text-muted-foreground">{t.onboarding.selectAll}</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {symptomOptions.map(s => (
                  <button
                    key={s}
                    onClick={() => toggleSymptom(s)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                      symptoms.includes(s)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border hover:border-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-6 text-center">
              <div className="text-5xl">🚽</div>
              <h2 className="text-2xl font-bold">{t.onboarding.howOften}</h2>
              <div className="space-y-3">
                {frequencyOptions.map(f => (
                  <Card
                    key={f}
                    onClick={() => setFrequency(f)}
                    className={`p-4 cursor-pointer transition-all hover:shadow-md text-left ${
                      frequency === f ? "ring-2 ring-primary bg-primary/10" : ""
                    }`}
                  >
                    <span className="font-medium">{f}</span>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-6 text-center">
              <div className="text-5xl">⏰</div>
              <h2 className="text-2xl font-bold">{t.onboarding.reminderTime}</h2>
              <p className="text-sm text-muted-foreground">{t.onboarding.whenRemind}</p>
              <Input
                type="time"
                value={reminderTime}
                onChange={e => setReminderTime(e.target.value)}
                className="text-center text-lg rounded-xl h-14 max-w-[200px] mx-auto"
              />
            </div>
          )}

          {step === 8 && (
            <div className="space-y-6 text-center py-8">
              <div className="text-7xl animate-scale-in">🎉</div>
              <h2 className="text-2xl font-bold">{t.onboarding.allSet} {name}!</h2>
              <Card className="p-5 text-left space-y-2">
                <div className="text-sm"><span className="text-muted-foreground">{t.onboarding.goal}</span> <span className="font-medium">{goal}</span></div>
                <div className="text-sm"><span className="text-muted-foreground">{t.onboarding.symptomsLabel}</span> <span className="font-medium">{symptoms.join(", ")}</span></div>
                <div className="text-sm"><span className="text-muted-foreground">{t.onboarding.frequency}</span> <span className="font-medium">{frequency}</span></div>
                <div className="text-sm"><span className="text-muted-foreground">{t.onboarding.reminder}</span> <span className="font-medium">{reminderTime}</span></div>
              </Card>
              <p className="text-muted-foreground">{t.onboarding.startJourney}</p>
            </div>
          )}
        </div>

        {step > 0 && (
          <div className="mt-8">
            <Button
              onClick={handleNext}
              disabled={!canNext || saving}
              size="lg"
              className="w-full rounded-2xl text-lg h-14"
            >
              {saving ? t.log.saving : step === STEPS - 1 ? t.onboarding.letsGo : t.onboarding.continue}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
