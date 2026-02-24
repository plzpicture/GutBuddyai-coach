import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Image, X, Loader2 } from "lucide-react";

interface PhotoUploadProps {
  userId: string;
  bucket: "meal-photos" | "stool-photos";
  onUploaded: (url: string) => void;
  optional?: boolean;
}

async function compressImage(file: File, maxWidth = 1024, maxSizeKB = 1024): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.8;
      const tryCompress = () => {
        canvas.toBlob(
          (blob) => {
            if (blob && (blob.size / 1024 > maxSizeKB) && quality > 0.3) {
              quality -= 0.1;
              tryCompress();
            } else {
              resolve(blob || file);
            }
          },
          "image/jpeg",
          quality
        );
      };
      tryCompress();
    };
    img.src = URL.createObjectURL(file);
  });
}

export default function PhotoUpload({ userId, bucket, onUploaded, optional }: PhotoUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploading(true);

    try {
      const compressed = await compressImage(file);
      const path = `${userId}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, compressed, { contentType: "image/jpeg", upsert: false });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onUploaded(data.publicUrl);
    } catch (err: any) {
      setError(err.message || "Upload failed");
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const remove = () => {
    setPreview(null);
    onUploaded("");
  };

  if (preview) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-0 relative">
          <img src={preview} alt="Preview" className="w-full max-h-48 object-cover" loading="lazy" />
          {uploading && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {!uploading && (
            <Button
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2 rounded-full h-8 w-8"
              onClick={remove}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1 rounded-xl h-12"
          onClick={() => cameraRef.current?.click()}
        >
          <Camera className="h-4 w-4 mr-2" />
          Take Photo
        </Button>
        <Button
          variant="outline"
          className="flex-1 rounded-xl h-12"
          onClick={() => galleryRef.current?.click()}
        >
          <Image className="h-4 w-4 mr-2" />
          Gallery
        </Button>
      </div>
      {optional && (
        <p className="text-xs text-muted-foreground text-center">
          🔒 Photos are private and encrypted. Only you can see them.
        </p>
      )}
      {error && (
        <p className="text-xs text-destructive text-center">
          {error.includes("permission") || error.includes("NotAllowed")
            ? "Please allow camera access in your device settings"
            : error}
        </p>
      )}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onInputChange}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onInputChange}
      />
    </div>
  );
}
