import './env.js'; // makes sure .env is loaded

const positiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const aiConfig = {
  apiKey: process.env.GEMINI_API_KEY,
  // model names change often: set GEMINI_MODEL in .env to a model shown in Google AI Studio
  model: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
  baseUrl: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta',
  timeoutMs: positiveInt(process.env.AI_TIMEOUT_MS, 12000),
  maxOutputTokens: 1024,
  monthlyTokenCap: positiveInt(process.env.AI_MONTHLY_TOKEN_CAP, 500000), // cost cap for the whole store
  dailyUserLimit: positiveInt(process.env.AI_DAILY_USER_LIMIT, 40), // messages per user per day
};

export const aiEnabled = () => Boolean(aiConfig.apiKey);