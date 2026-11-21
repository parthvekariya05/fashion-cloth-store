import { aiConfig } from '../config/ai.js';

export class AiError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind; // 'timeout' or 'failed'
  }
}

// Calls the Gemini API once. The API key travels in a header, never in the URL or the logs.
export async function askGemini({ system, user }) {
  const url = `${aiConfig.baseUrl}/models/${encodeURIComponent(aiConfig.model)}:generateContent`;

  const body = (jsonMode) => ({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: aiConfig.maxOutputTokens,
      ...(jsonMode && { responseMimeType: 'application/json' }),
    },
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), aiConfig.timeoutMs);

  const post = (payload) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': aiConfig.apiKey },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

  try {
    let res = await post(body(true));
    if (res.status === 400) res = await post(body(false)); // some models reject JSON mode: retry without it

    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.json())?.error?.message || '';
      } catch {
        // ignore
      }
      console.error(`Gemini API error ${res.status}: ${detail.slice(0, 200)}`);
      throw new AiError('failed', `Gemini returned ${res.status}`);
    }

    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text)
      .filter(Boolean)
      .join('');
    if (!text) throw new AiError('failed', 'Empty AI response');

    return { text, tokens: Number(data?.usageMetadata?.totalTokenCount) || 0 };
  } catch (err) {
    if (err instanceof AiError) throw err;
    if (err.name === 'AbortError') throw new AiError('timeout', 'AI request timed out');
    throw new AiError('failed', err.message);
  } finally {
    clearTimeout(timer);
  }
}