import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;

    const [profileRes, mealsRes, stoolsRes, wellnessRes, exerciseRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase.from("meal_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(5),
      supabase.from("stool_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(3),
      supabase.from("daily_wellness").select("*").eq("user_id", userId).order("date", { ascending: false }).limit(3),
      supabase.from("exercise_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(3),
    ]);

    const profile = profileRes.data;
    const meals = (mealsRes.data || []).map((m: any) => `${m.meal_type}: ${m.calories} kcal`).join(", ");
    const stools = (stoolsRes.data || []).map((s: any) => `Bristol ${s.bristol_type}`).join(", ");
    const wellness = wellnessRes.data?.[0];
    const exercises = (exerciseRes.data || []).map((e: any) => `${e.exercise_type}: ${e.duration_minutes}min`).join(", ");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are GutBuddy AI. Generate a short, personalized daily gut health tip (1-2 sentences, use an emoji). Based on the user's data, give an actionable recommendation.`,
          },
          {
            role: "user",
            content: `User: ${profile?.nickname || "User"}, Goal: ${profile?.goal || "gut health"}, Symptoms: ${(profile?.symptoms || []).join(", ") || "none"}.
Recent meals: ${meals || "none logged"}.
Recent stools: ${stools || "none logged"}.
Recent exercises: ${exercises || "none logged"}.
Mood: ${wellness?.mood || "unknown"}, Water: ${wellness?.water_cups ?? "unknown"} cups.
Generate a daily insight.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Failed to generate insight" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const insight = data.choices?.[0]?.message?.content || "Stay hydrated and eat more fiber today! 💧🥦";

    return new Response(JSON.stringify({ insight }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("daily-insight error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
