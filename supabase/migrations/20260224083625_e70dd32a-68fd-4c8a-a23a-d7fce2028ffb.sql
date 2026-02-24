
-- Add photo_url column to stool_logs
ALTER TABLE public.stool_logs ADD COLUMN IF NOT EXISTS photo_url text;

-- Create stool-photos storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('stool-photos', 'stool-photos', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for stool-photos bucket
CREATE POLICY "Users can upload own stool photos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'stool-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own stool photos"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'stool-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete own stool photos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'stool-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Also allow public read for stool-photos since bucket is public
CREATE POLICY "Public read stool photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'stool-photos');
