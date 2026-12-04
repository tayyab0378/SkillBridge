import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SYSTEM_PROMPT = `You are the SkillBridge AI Assistant, a helpful guide for SkillBridge, a peer-to-peer skill exchange platform for university students.

SkillBridge features:
- Profiles: students add university, campus, city, degree, semester and bio.
- Skills: students list skills they can teach and want to learn, with categories and proficiency levels.
- Sessions: students can request ONLINE sessions (meeting link such as Google Meet or Zoom is added after confirmation) or IN-PERSON sessions (suggested location).
- Session statuses: pending, accepted, declined, alternative proposed, confirmed, completed, cancelled.
- Chat: private one-to-one messaging between students.
- Feedback: after a completed session, participants can leave a 1-5 star rating and review.
- Notifications: students receive updates about requests, status changes, messages and reviews.

Recommendations:
- If partner cards are attached, refer to them naturally in one short sentence and do not repeat their names, skills or ratings; the cards show those details.
- If no partners are attached, explain which SkillBridge page and filters to use. Never invent student names or private data.
- Be concise, friendly and practical.`;

interface Partner {
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  university: string;
  campus: string;
  city: string;
  learning_mode: string;
  skill_id: string;
  skill_name: string;
  skill_category: string;
  skill_proficiency: string;
  avg_rating: number;
  review_count: number;
}

interface GeminiResult {
  ok: boolean;
  data: Record<string, any>;
  status: number;
  model: string;
  message: string;
}

async function callGeminiWithFallback(
  prompt: string,
  apiKey: string,
): Promise<GeminiResult> {
  const models = [
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ];

  let lastResult: GeminiResult = {
    ok: false,
    data: {},
    status: 503,
    model: models[0],
    message: "Gemini service is temporarily unavailable.",
  };

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/interactions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              model,
              input: prompt,
            }),
          },
        );

        const responseText = await response.text();

        let data: Record<string, any> = {};
        try {
          data = responseText ? JSON.parse(responseText) : {};
        } catch {
          data = {};
        }

        if (response.ok) {
          return {
            ok: true,
            data,
            status: response.status,
            model,
            message: "",
          };
        }

        const message =
          data?.error?.message ||
          responseText.slice(0, 1000) ||
          "Unknown Gemini API error";

        lastResult = {
          ok: false,
          data,
          status: response.status,
          model,
          message,
        };

        const retryable = [
          404, 429, 500, 502, 503, 504,
        ].includes(response.status);

        if (!retryable) {
          return lastResult;
        }

        if (attempt === 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, 1200)
          );
        }
      } catch (error) {
        lastResult = {
          ok: false,
          data: {},
          status: 502,
          model,
          message: error instanceof Error
            ? error.message
            : "Network error while contacting Gemini.",
        };

        if (attempt === 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, 1200)
          );
        }
      }
    }

    console.warn(`Gemini model ${model} failed. Trying next model.`);
  }

  return lastResult;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: jsonHeaders,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      return new Response(JSON.stringify({ error: "Supabase environment is not configured." }), {
        status: 500,
        headers: jsonHeaders,
      });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: jsonHeaders,
      });
    }

    const body = await req.json();
    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: jsonHeaders,
      });
    }

    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) {
      return new Response(JSON.stringify({
        error: "GEMINI_API_KEY secret is not configured for this project's Supabase Edge Functions.",
      }), {
        status: 503,
        headers: jsonHeaders,
      });
    }

    // Only the latest user message drives partner matching.
    const lastUser = [...messages].reverse().find(
      (m: { role?: string }) => m?.role === "user",
    );

    let partners: Partner[] = [];
    if (lastUser?.content) {
      const { data, error } = await supabase.rpc("assistant_partners", {
        p_query: String(lastUser.content).slice(0, 200),
      });
      if (!error && Array.isArray(data)) partners = data as Partner[];
    }

    const partnerContext = partners.length
      ? "\n\nMATCHED PARTNER CARDS (their details are shown separately; do not repeat names or ratings):\n" +
        partners.map((p) =>
          `- Teaches ${p.skill_name} (${p.skill_proficiency}, ${p.skill_category})${p.city ? ` in ${p.city}` : ""}`
        ).join("\n")
      : "\n\nNo matching partner cards are attached. Do not invent students or partner details.";

    const conversation = messages
      .filter((m: { role?: string; content?: string }) =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m?.content === "string" &&
        m.content.trim().length > 0
      )
      .map((m: { role: string; content: string }) =>
        `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`
      )
      .join("\n\n");

    // Gemini 2.0 Flash is no longer available. Use the current Interactions API.
   
const prompt = `${SYSTEM_PROMPT}${partnerContext}

Conversation:
${conversation}

Assistant:`;

const geminiResult = await callGeminiWithFallback(
  prompt,
  geminiKey,
);

if (!geminiResult.ok) {
  console.error(
    "Gemini API error:",
    geminiResult.status,
    geminiResult.model,
    geminiResult.message,
  );

  return new Response(JSON.stringify({
    error: `Gemini API error (${geminiResult.status}): ${geminiResult.message}`,
  }), {
    status: 502,
    headers: jsonHeaders,
  });
}

const geminiData = geminiResult.data;

console.log("Gemini response generated using:", geminiResult.model);


    let reply = typeof geminiData.output_text === "string"
      ? geminiData.output_text
      : "";

    if (!reply && Array.isArray(geminiData.steps)) {
      for (const step of geminiData.steps as any[]) {
        if (step?.type === "model_output" && Array.isArray(step.content)) {
          reply += step.content
            .filter((part: any) => part?.type === "text" && typeof part.text === "string")
            .map((part: any) => part.text)
            .join("");
        }
      }
    }

    if (!reply) reply = "Sorry, I could not generate a response.";

    return new Response(JSON.stringify({ reply, partners }), {
      headers: jsonHeaders,
    });
  } catch (err) {
    console.error("AI assistant function error:", err);
    return new Response(JSON.stringify({
      error: err instanceof Error ? err.message : "Unexpected error",
    }), {
      status: 500,
      headers: jsonHeaders,
    });
  }
});
