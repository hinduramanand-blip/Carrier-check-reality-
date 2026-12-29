import { GoogleGenAI } from "@google/genai";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export default async (request: Request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: "AI service is not configured. Set GEMINI_API_KEY in Netlify environment variables." }, 503);

  let body: any;
  try {
    const raw = await request.text();
    if (raw.length > 50000) return json({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON request." }, 400);
  }
  const { modelName, contents, config } = body ?? {};
  if (typeof modelName !== "string" || !/^gemini-[a-zA-Z0-9.-]+$/.test(modelName) ||
      typeof contents !== "string" || contents.length < 1 || contents.length > 30000 ||
      (config !== undefined && (typeof config !== "object" || config === null || Array.isArray(config)))) {
    return json({ error: "Invalid AI request." }, 400);
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({ model: modelName, contents, config });
    return json({ text: response.text ?? "" });
  } catch (error) {
    console.error("Gemini request failed", error);
    return json({ error: "AI generation failed. Please try again later." }, 502);
  }
};