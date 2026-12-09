// Minimal Google Gemini client (free tier: https://aistudio.google.com/apikey).
// All calls are server-side, so the API key never reaches the browser.

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export function aiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function aiModel() {
  return MODEL;
}

// Asks Gemini for JSON matching `schema` and returns the parsed object.
export async function generateJSON({ system, prompt, schema }) {
  if (!aiEnabled()) throw new Error('GEMINI_API_KEY is not set.');

  const generationConfig = {
    responseMimeType: 'application/json',
    responseSchema: schema,
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(25000),
    }
  );

  if (!res.ok) {
    if (res.status === 429) throw new Error('The free AI quota is used up for now. Try again in a minute.');
    throw new Error(`AI request failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text || '')
    .join('') || '';
  if (!text) throw new Error('The AI returned an empty answer.');
  return JSON.parse(text);
}

// Small helpers for Gemini's response schema format.
export const S = {
  str: (description) => ({ type: 'STRING', ...(description && { description }) }),
  int: (description) => ({ type: 'INTEGER', ...(description && { description }) }),
  enum: (values, description) => ({ type: 'STRING', enum: values, ...(description && { description }) }),
  arr: (items, description) => ({ type: 'ARRAY', items, ...(description && { description }) }),
  obj: (properties, required = Object.keys(properties)) => ({ type: 'OBJECT', properties, required }),
};
