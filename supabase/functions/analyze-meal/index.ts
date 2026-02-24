import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

    const { food_name, photo_url } = await req.json();

    const userContent: any[] = [];

    if (photo_url) {
      userContent.push({
        type: "image_url",
        image_url: { url: photo_url },
      });
      userContent.push({
        type: "text",
        text: `Analyze this meal photo${food_name ? ` (the user says it's "${food_name}")` : ""}. Identify the foods and estimate nutritional content.`,
      });
    } else if (food_name) {
      userContent.push({
        type: "text",
        text: `Estimate the nutritional content for this meal: "${food_name}".`,
      });
    } else {
      return new Response(JSON.stringify({ error: "Provide food_name or photo_url" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `Analyze this meal. Identify the foods and estimate nutritional content.
You MUST call the report_nutrition function with your analysis.`,
          },
          { role: "user", content: userContent },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_nutrition",
              description: "Report the nutritional analysis of the meal",
              parameters: {
                type: "object",
                properties: {
                  foods: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        calories: { type: "number" },
                        carbs: { type: "number" },
                        protein: { type: "number" },
                        fat: { type: "number" },
                        fiber: { type: "number" },
                      },
                      required: ["name", "calories", "carbs", "protein", "fat", "fiber"],
                    },
                  },
                  total: {
                    type: "object",
                    properties: {
                      calories: { type: "number" },
                      carbs: { type: "number" },
                      protein: { type: "number" },
                      fat: { type: "number" },
                      fiber: { type: "number" },
                    },
                    required: ["calories", "carbs", "protein", "fat", "fiber"],
                  },
                  gut_health_note: { type: "string" },
                },
                required: ["foods", "total", "gut_health_note"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_nutrition" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Could not parse nutrition data" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-meal error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
