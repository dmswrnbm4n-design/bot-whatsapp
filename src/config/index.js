import dotenv from 'dotenv';
dotenv.config();

export const config = {
  // Bot
  sessionDir: process.env.SESSION_DIR || './session_auth',
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // AI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',

  // External APIs
  openweatherApiKey: process.env.OPENWEATHER_API_KEY || '',
  tinyurlEnabled: process.env.TINYURL_API_ENABLED === 'true',

  // Admins
  adminNumbers: (process.env.ADMIN_NUMBERS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),

  // Rate limiting
  rateLimitMax: 10, // commands per minute per user
  rateLimitWindow: 60 * 1000, // 1 minute
};