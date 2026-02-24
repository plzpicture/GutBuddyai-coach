import { supabase } from "@/integrations/supabase/client";

// Profile helpers
export async function getProfile(userId: string) {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return data;
}

export async function upsertProfile(userId: string, profile: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...profile } as any)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Meal helpers
export async function getMeals(userId: string) {
  const { data } = await supabase
    .from("meal_logs")
    .select("*")
    .eq("user_id", userId)
    .order("logged_at", { ascending: false });
  return data || [];
}

export async function addMeal(userId: string, meal: {
  meal_type: string;
  food_items: unknown;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
  photo_url?: string;
}) {
  const { error } = await supabase.from("meal_logs").insert({ user_id: userId, ...meal } as any);
  if (error) throw error;
}

// Stool helpers
export async function getStools(userId: string) {
  const { data } = await supabase
    .from("stool_logs")
    .select("*")
    .eq("user_id", userId)
    .order("logged_at", { ascending: false });
  return data || [];
}

export async function addStool(userId: string, stool: {
  bristol_type: number;
  symptoms: string[];
  notes?: string;
  photo_url?: string;
}) {
  const { error } = await supabase.from("stool_logs").insert({ user_id: userId, ...stool } as any);
  if (error) throw error;
}

// Exercise helpers
export async function getExercises(userId: string) {
  const { data } = await supabase
    .from("exercise_logs")
    .select("*")
    .eq("user_id", userId)
    .order("logged_at", { ascending: false });
  return data || [];
}

export async function addExercise(userId: string, exercise: {
  exercise_type: string;
  duration_minutes: number;
  intensity: string;
  calories_burned: number;
  source?: string;
  notes?: string;
}) {
  const { error } = await supabase.from("exercise_logs").insert({ user_id: userId, source: "manual", ...exercise } as any);
  if (error) throw error;
}

// Wellness helpers
export async function getWellness(userId: string) {
  const { data } = await supabase
    .from("daily_wellness")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false });
  return data || [];
}

export async function upsertWellness(userId: string, wellness: {
  mood: string;
  water_cups: number;
  gut_score: number;
  date: string;
}) {
  const { error } = await supabase
    .from("daily_wellness")
    .upsert({ user_id: userId, ...wellness } as any, { onConflict: "user_id,date" });
  if (error) throw error;
}

// Chat helpers
export async function getChatMessages(userId: string) {
  const { data } = await supabase
    .from("chat_messages")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  return data || [];
}

export async function addChatMessage(userId: string, role: string, content: string) {
  const { error } = await supabase
    .from("chat_messages")
    .insert({ user_id: userId, role, content } as any);
  if (error) throw error;
}

// XP / Streak helpers
export async function addXP(userId: string, amount: number) {
  const profile = await getProfile(userId);
  if (!profile) return;
  const newXp = ((profile as any).xp || 0) + amount;
  const thresholds = [0, 50, 150, 300, 500];
  let newLevel = 1;
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (newXp >= thresholds[i]) { newLevel = i + 1; break; }
  }
  await upsertProfile(userId, { xp: newXp, level: newLevel });
}

export async function updateStreak(userId: string) {
  const profile = await getProfile(userId);
  if (!profile) return;
  const p = profile as any;
  const today = new Date().toISOString().split("T")[0];
  if (p.last_log_date === today) return;
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const newStreak = p.last_log_date === yesterday ? (p.streak || 0) + 1 : 1;
  await upsertProfile(userId, { streak: newStreak, last_log_date: today });
}

// Gut score calculation
export async function computeGutScore(userId: string): Promise<number> {
  const stools = await getStools(userId);
  const wellness = await getWellness(userId);
  if (stools.length === 0 && wellness.length === 0) return 72;
  let score = 60;
  const recentStool = stools[0] as any;
  if (recentStool) {
    if (recentStool.bristol_type === 4) score += 20;
    else if (recentStool.bristol_type === 3 || recentStool.bristol_type === 5) score += 10;
    if (!recentStool.symptoms || recentStool.symptoms.length === 0) score += 5;
  }
  const recentWellness = wellness[0] as any;
  if (recentWellness) {
    const moodScores: Record<string, number> = { terrible: 1, bad: 2, okay: 3, good: 4, great: 5 };
    score += (moodScores[recentWellness.mood] || 3) * 2;
    if (recentWellness.water_cups >= 8) score += 5;
  }
  return Math.min(100, Math.max(0, score));
}
