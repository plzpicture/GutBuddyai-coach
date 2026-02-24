
-- profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT,
  gender TEXT,
  goal TEXT,
  symptoms TEXT[] DEFAULT '{}',
  bowel_frequency TEXT,
  reminder_time TIME,
  language TEXT DEFAULT 'en',
  onboarding_complete BOOLEAN DEFAULT false,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  streak INTEGER DEFAULT 0,
  last_log_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- meal_logs table
CREATE TABLE public.meal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  meal_type TEXT NOT NULL,
  food_items JSONB DEFAULT '[]',
  photo_url TEXT,
  calories INTEGER DEFAULT 0,
  carbs REAL DEFAULT 0,
  protein REAL DEFAULT 0,
  fat REAL DEFAULT 0,
  fiber REAL DEFAULT 0,
  logged_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own meals" ON public.meal_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own meals" ON public.meal_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own meals" ON public.meal_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own meals" ON public.meal_logs FOR DELETE USING (auth.uid() = user_id);

-- stool_logs table
CREATE TABLE public.stool_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  bristol_type INTEGER NOT NULL CHECK (bristol_type >= 1 AND bristol_type <= 7),
  symptoms TEXT[] DEFAULT '{}',
  notes TEXT,
  logged_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.stool_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own stools" ON public.stool_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own stools" ON public.stool_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own stools" ON public.stool_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own stools" ON public.stool_logs FOR DELETE USING (auth.uid() = user_id);

-- daily_wellness table
CREATE TABLE public.daily_wellness (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  mood TEXT NOT NULL,
  water_cups INTEGER DEFAULT 0,
  gut_score INTEGER DEFAULT 0 CHECK (gut_score >= 0 AND gut_score <= 100),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

ALTER TABLE public.daily_wellness ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own wellness" ON public.daily_wellness FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own wellness" ON public.daily_wellness FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own wellness" ON public.daily_wellness FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own wellness" ON public.daily_wellness FOR DELETE USING (auth.uid() = user_id);

-- chat_messages table
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own messages" ON public.chat_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own messages" ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own messages" ON public.chat_messages FOR DELETE USING (auth.uid() = user_id);

-- meal-photos storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('meal-photos', 'meal-photos', true);

CREATE POLICY "Users can upload own photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Anyone can view meal photos" ON storage.objects FOR SELECT USING (bucket_id = 'meal-photos');
CREATE POLICY "Users can delete own photos" ON storage.objects FOR DELETE USING (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
