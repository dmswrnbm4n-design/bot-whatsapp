import axios from 'axios';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

// Cache conversation context per user (last 5 messages)
const memoryCache = new Map();

export const aiService = {
  async chat(userId, prompt) {
    if (!config.openaiApiKey || config.openaiApiKey.startsWith('sk-...')) {
      return "⚠️ Clé API OpenAI non configurée. Ajoute `OPENAI_API_KEY` dans le fichier `.env` !";
    }

    try {
      const history = memoryCache.get(userId) || [];
      history.push({ role: 'user', content: prompt });

      // Keep only last 10 messages (5 turns)
      if (history.length > 10) history.shift();

      const messages = [
        {
          role: 'system',
          content: 'Tu es un assistant IA serviable, courtois et concis intégré dans un bot WhatsApp. Réponds de façon claire, adaptée au format mobile.',
        },
        ...history,
      ];

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: config.openaiModel,
          messages,
          max_tokens: 800,
          temperature: 0.7,
        },
        {
          headers: {
            'Authorization': `Bearer ${config.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      const reply = response.data.choices[0].message.content.trim();
      history.push({ role: 'assistant', content: reply });
      memoryCache.set(userId, history);

      return reply;
    } catch (error) {
      logger.error('OpenAI Error:', { error: error?.response?.data || error?.message });
      if (error?.response?.status === 401) {
        return "❌ Clé API OpenAI invalide ou expirée.";
      }
      return `❌ Erreur IA : ${error?.response?.data?.error?.message || error.message}`;
    }
  },

  clearMemory(userId) {
    memoryCache.delete(userId);
  },
};