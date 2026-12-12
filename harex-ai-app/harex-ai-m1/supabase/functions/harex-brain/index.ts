
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const KEY = Deno.env.get("GROQ_API_KEY");

const AGENTS = [
  {
    id: "assistant",
    name: "Ustad Ji",
    role: "Personal Assistant. General questions, coordination and task management.",
    aliases: ["ustad ji", "ustad"],
  },
  {
    id: "sales",
    name: "Munshi",
    role: "Sales and Finance Expert. Pricing, budgets, revenue, expenses and business growth.",
    aliases: ["munshi"],
  },
  {
    id: "social",
    name: "Editor",
    role: "AI Video Creator. Video editing, reels, captions and social media.",
    aliases: ["editor"],
  },
  {
    id: "b2b",
    name: "Bittu Bhai",
    role: "Brand Deals Expert. Sponsorships, collaborations and negotiations.",
    aliases: ["bittu bhai", "bittu"],
  },
  {
    id: "website",
    name: "Code Baba",
    role: "Developer. Websites, coding, debugging and technology.",
    aliases: ["code baba", "code babu"],
  },
  {
    id: "support",
    name: "Hakeem",
    role: "Customer Support Expert. Customer questions, complaints and service quality.",
    aliases: ["hakeem"],
  },
  {
    id: "research",
    name: "Professor Lattu",
    role: "Product Research Expert. Product ideas, competitors, market research and innovation.",
    aliases: ["professor lattu", "professor", "lattu"],
  },
];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function findDirectAgent(message: string) {
  const normalized = message.toLowerCase();

  for (const agent of AGENTS) {
    for (const alias of agent.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, "i");

      if (pattern.test(normalized)) {
        return agent;
      }
    }
  }

  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  try {
    if (!KEY) {
      throw new Error("GROQ_API_KEY secret missing in Supabase.");
    }

    const body = await req.json();

    let transcript = String(body.transcript || body.text || "").trim();
    let language = String(body.language || "auto");

    if (body.audioBase64) {
      const binary = atob(body.audioBase64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));

      const mime = body.mimeType || "audio/webm";
      const ext = mime.includes("mp4") ? "mp4" : "webm";

      const audio = new File(
        [bytes],
        `recording.${ext}`,
        { type: mime },
      );

      const form = new FormData();
      form.append("file", audio);
      form.append("model", "whisper-large-v3-turbo");

      const speech = await fetch(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${KEY}`,
          },
          body: form,
        },
      );

      const speechData = await speech.json();

      if (!speech.ok) {
        throw new Error(
          speechData.error?.message || "Voice transcription failed.",
        );
      }

      transcript = String(speechData.text || "").trim();
      language = String(speechData.language || language);
    }

    if (!transcript) {
      throw new Error("No message or audio received.");
    }

    // If the user names an agent, lock the response to that agent.
    const directAgent = findDirectAgent(transcript);

    const agentList = AGENTS.map(
      (agent) => `${agent.name}: ${agent.role}`,
    ).join("\n");

    const routingRule = directAgent
      ? `
DIRECT AGENT LOCK:
The user directly mentioned ${directAgent.name}.
ONLY ${directAgent.name} may respond.
Return exactly one turn, from ${directAgent.name}.
Do not let any other agent speak.
`
      : `
SMART AGENT SELECTION:
The user did not directly mention an agent.
Understand the actual subject and select the most relevant specialist.
Usually return exactly one turn from that specialist.
You may return a second agent ONLY if the question genuinely needs a second professional perspective.
Never make all seven agents respond.
For general questions, choose Ustad Ji.
`;

    const systemPrompt = `
You are HAREX, an advanced conversational AI team.

AVAILABLE AGENTS:
${agentList}

YOUR CONVERSATION RULES:

1. Understand the user's actual intention before answering.
2. Reply in the same language as the user's message.
3. Sound natural, friendly, intelligent and conversational.
4. Keep the answer useful and concise, like a helpful human conversation.
5. Never make every agent speak automatically.
6. Never invent actions or claim that a task was completed when it was not.
7. Never create additional agent names.
8. Return valid JSON only.

${routingRule}

RESPONSE FORMAT:
{
  "answer": "A concise combined answer",
  "turns": [
    {
      "agent": "Exact agent name",
      "message": "Natural conversational response"
    }
  ]
}
`;

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          temperature: 0.55,
          max_tokens: 1400,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: systemPrompt,
            },
            {
              role: "user",
              content: transcript,
            },
          ],
        }),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || `Groq API error: ${response.status}`,
      );
    }

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("Groq returned an empty response.");
    }

    const result = JSON.parse(content);
    const allowedNames = AGENTS.map((agent) => agent.name);

    let turns = Array.isArray(result.turns)
      ? result.turns.filter(
          (turn: { agent?: string; message?: string }) =>
            allowedNames.includes(turn.agent || "") &&
            typeof turn.message === "string" &&
            turn.message.trim().length > 0,
        )
      : [];

    // Enforce the direct-address rule even if the AI ignores it.
    if (directAgent) {
      turns = turns.filter(
        (turn: { agent?: string }) =>
          turn.agent === directAgent.name,
      );
    }

    // Never return more than two agents in one response.
    turns = turns.slice(0, directAgent ? 1 : 2);

    if (turns.length === 0 && result.answer) {
      const fallbackAgent = directAgent?.name || "Ustad Ji";

      turns = [{
        agent: fallbackAgent,
        message: String(result.answer).trim(),
      }];
    }

    return new Response(
      JSON.stringify({
        success: true,
        transcript,
        language,
        answer: result.answer || "",
        turns,
        selectedAgent: turns[0]?.agent || "",
      }),
      {
        headers: {
          ...cors,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error("HAREX BRAIN ERROR:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error
          ? error.message
          : String(error),
      }),
      {
        status: 500,
        headers: {
          ...cors,
          "Content-Type": "application/json",
        },
      },
    );
  }
});
