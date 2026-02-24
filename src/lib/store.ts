// localStorage helpers for GutBuddy

export interface UserProfile {
  name: string;
  gender: string;
  goal: string;
  symptoms: string[];
  bowelFrequency: string;
  reminderTime: string;
  onboardingComplete: boolean;
  xp: number;
  level: number;
  streak: number;
  lastLogDate: string;
}

export interface MealEntry {
  id: string;
  date: string;
  mealType: string;
  foods: { name: string; calories: number; carbs: number; protein: number; fat: number; fiber: number }[];
  photo?: string;
  timestamp: string;
}

export interface StoolEntry {
  id: string;
  date: string;
  bristolType: number;
  time: string;
  symptoms: string[];
  notes: string;
  timestamp: string;
}

export interface WellnessEntry {
  id: string;
  date: string;
  mood: number;
  waterIntake: number;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const KEYS = {
  profile: 'gutbuddy_profile',
  meals: 'gutbuddy_meals',
  stools: 'gutbuddy_stools',
  wellness: 'gutbuddy_wellness',
  chat: 'gutbuddy_chat',
  badges: 'gutbuddy_badges',
} as const;

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function set(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export const store = {
  getProfile: (): UserProfile | null => get(KEYS.profile, null),
  setProfile: (p: UserProfile) => set(KEYS.profile, p),

  getMeals: (): MealEntry[] => get(KEYS.meals, []),
  addMeal: (m: MealEntry) => { const all = store.getMeals(); all.push(m); set(KEYS.meals, all); },

  getStools: (): StoolEntry[] => get(KEYS.stools, []),
  addStool: (s: StoolEntry) => { const all = store.getStools(); all.push(s); set(KEYS.stools, all); },

  getWellness: (): WellnessEntry[] => get(KEYS.wellness, []),
  addWellness: (w: WellnessEntry) => { const all = store.getWellness(); all.push(w); set(KEYS.wellness, all); },

  getChat: (): ChatMessage[] => get(KEYS.chat, []),
  setChat: (msgs: ChatMessage[]) => set(KEYS.chat, msgs),

  getBadges: (): string[] => get(KEYS.badges, []),
  setBadges: (b: string[]) => set(KEYS.badges, b),

  addXP: (amount: number) => {
    const p = store.getProfile();
    if (!p) return;
    p.xp += amount;
    // Level thresholds: 0, 50, 150, 300, 500
    const thresholds = [0, 50, 150, 300, 500];
    let newLevel = 1;
    for (let i = thresholds.length - 1; i >= 0; i--) {
      if (p.xp >= thresholds[i]) { newLevel = i + 1; break; }
    }
    p.level = newLevel;
    store.setProfile(p);
  },

  updateStreak: () => {
    const p = store.getProfile();
    if (!p) return;
    const today = new Date().toISOString().split('T')[0];
    if (p.lastLogDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    p.streak = p.lastLogDate === yesterday ? p.streak + 1 : 1;
    p.lastLogDate = today;
    store.setProfile(p);
  },

  getGutScore: (): number => {
    // Simulated gut score based on recent logs
    const stools = store.getStools();
    const wellness = store.getWellness();
    if (stools.length === 0 && wellness.length === 0) return 72;
    let score = 60;
    const recentStool = stools[stools.length - 1];
    if (recentStool) {
      if (recentStool.bristolType === 4) score += 20;
      else if (recentStool.bristolType === 3 || recentStool.bristolType === 5) score += 10;
      if (recentStool.symptoms.length === 0) score += 5;
    }
    const recentWellness = wellness[wellness.length - 1];
    if (recentWellness) {
      score += recentWellness.mood * 2;
      if (recentWellness.waterIntake >= 8) score += 5;
    }
    return Math.min(100, Math.max(0, score));
  },

  seedMockData: () => {
    if (store.getMeals().length > 0) return; // already seeded
    const today = new Date();
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today); d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const mockMeals: MealEntry[] = dates.flatMap(date => ([
      { id: `m-${date}-1`, date, mealType: 'breakfast', foods: [{ name: 'Oatmeal with berries', calories: 350, carbs: 55, protein: 12, fat: 8, fiber: 7 }], timestamp: `${date}T08:00:00` },
      { id: `m-${date}-2`, date, mealType: 'lunch', foods: [{ name: 'Grilled chicken salad', calories: 420, carbs: 18, protein: 38, fat: 22, fiber: 5 }], timestamp: `${date}T12:30:00` },
    ]));

    const mockStools: StoolEntry[] = dates.map((date, i) => ({
      id: `s-${date}`, date, bristolType: [3, 4, 4, 5, 4, 3, 4][i], time: '09:00',
      symptoms: i === 3 ? ['bloating'] : [], notes: '', timestamp: `${date}T09:00:00`,
    }));

    const mockWellness: WellnessEntry[] = dates.map((date, i) => ({
      id: `w-${date}`, date, mood: [3, 4, 4, 2, 5, 4, 4][i], waterIntake: [6, 8, 7, 5, 9, 8, 7][i],
      timestamp: `${date}T20:00:00`,
    }));

    set(KEYS.meals, mockMeals);
    set(KEYS.stools, mockStools);
    set(KEYS.wellness, mockWellness);
  },
};
