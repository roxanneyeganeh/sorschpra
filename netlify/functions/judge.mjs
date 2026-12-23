// Checks answers that aren't on a prompt's built-in list.
// Needs the ANTHROPIC_API_KEY environment variable set in Netlify (Project configuration > Environment variables).
const MODEL = "claude-haiku-5-5";

export function judgePrompt(q, a, common) {
  return `You are the answer checker for a trivia game. Players type one answer to an open-ended prompt, in any language.

Prompt: "${q}"
Player's answer: "${a}"
Examples of the most common answers (for calibrating rarity only): ${common.join(", ") || "none"}

Decide if the answer genuinely and correctly fits the prompt, meeting every condition in it. It must be a real thing that truly exists, not made up, not a joke, and not a near miss. Accept answers in any language, nicknames, and minor misspellings of real things.
If it fits, rate how rare it is among answers people would give: 1 = very common, 2 = common, 3 = moderately known, 4 = uncommon, 5 = rare or niche.

Reply with JSON only, no other text: {"valid": true or false, "name": "the answer's usual English name", "rarity": 1-5}`;
}

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!key) return Response.json({ error: "not configured" }, { status: 503 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "bad request" }, { status: 400 }); }
  const q = String(body.q || "").slice(0, 160), a = String(body.a || "").slice(0, 80);
  const common = Array.isArray(body.common) ? body.common.slice(0, 12).map(x => String(x).slice(0, 60)) : [];
  if (!q || !a.trim()) return Response.json({ error: "bad request" }, { status: 400 });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 150, messages: [{ role: "user", content: judgePrompt(q, a, common) }] })
  });
  if (!r.ok) return Response.json({ error: "checker unavailable" }, { status: 502 });
  const data = await r.json();
  const text = (data.content || []).map(c => c.text || "").join("");
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return Response.json({ valid: false });
  try {
    const out = JSON.parse(m[0]);
    return Response.json({ valid: !!out.valid, name: String(out.name || a).slice(0, 80), rarity: Math.max(1, Math.min(5, Math.round(+out.rarity || 4))) });
  } catch { return Response.json({ valid: false }); }
};

export const config = { path: "/api/judge" };
