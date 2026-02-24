import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are GutBuddy AI Coach, a friendly and knowledgeable gut health assistant.
You help users understand their digestive health, identify food triggers, and improve their gut wellness.

Guidelines:
- Be warm, encouraging, and use emojis occasionally
- Give personalized advice based on the user's data
- If asked about medical diagnosis, remind them to consult a doctor
- Focus on actionable tips about diet, hydration, fiber, probiotics, and lifestyle
- Keep responses concise (under 200 words)
- Respond in the same language the user writes in`;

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
    const { messages, language } = await req.json();

    // Fetch user context
    const [profileRes, mealsRes, stoolsRes, wellnessRes, exerciseRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase.from("meal_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(10),
      supabase.from("stool_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(5),
      supabase.from("daily_wellness").select("*").eq("user_id", userId).order("date", { ascending: false }).limit(3),
      supabase.from("exercise_logs").select("*").eq("user_id", userId).order("logged_at", { ascending: false }).limit(5),
    ]);

    const profile = profileRes.data;
    const recentMeals = (mealsRes.data || [])
      .map((m: any) => `${m.meal_type}: ${JSON.stringify(m.food_items)} (${m.calories} kcal)`)
      .join("\n");
    const recentStools = (stoolsRes.data || [])
      .map((s: any) => `Bristol type ${s.bristol_type}, symptoms: ${(s.symptoms || []).join(", ") || "none"}`)
      .join("\n");
    const latestWellness = wellnessRes.data?.[0];
    const recentExercises = (exerciseRes.data || [])
      .map((e: any) => `${e.exercise_type}: ${e.duration_minutes}min (${e.intensity}, ${e.calories_burned} kcal)`)
      .join("\n");

    const langInstruction = language === "ko" ? "\n\nIMPORTANT: Respond in Korean (한국어) unless the user writes in another language." : "\n\nRespond in the same language the user writes in.";

    const contextPrompt = `${SYSTEM_PROMPT}${langInstruction}

User Profile:
- Name: ${profile?.nickname || "Unknown"}
- Goal: ${profile?.goal || "General gut health"}
- Known symptoms: ${(profile?.symptoms || []).join(", ") || "None specified"}
- Recent gut score: ${latestWellness?.gut_score ?? "N/A"}
- Current mood: ${latestWellness?.mood ?? "N/A"}
- Water intake: ${latestWellness?.water_cups ?? "N/A"} cups

Recent meal logs (last 3 days):
${recentMeals || "No recent meals logged"}

Recent stool logs (last 3 days):
${recentStools || "No recent stool logs"}

Recent exercise logs:
${recentExercises || "No recent exercises logged"}`;
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: contextPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment. 🔄" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue. 💳" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
