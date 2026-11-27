import { logger, logError } from './logger.js';

export class BotError extends Error {
  constructor(message, public code = 'BOT_ERROR', public userMessage = null) {
    super(message);
    this.name = 'BotError';
  }
}

export async function safeExecute(fn, context = 'Operation') {
  try {
    return await fn();
  } catch (error) {
    logError(context, error);
    if (error instanceof BotError && error.userMessage) {
      throw new Error(error.userMessage);
    }
    throw new Error(`❌ Une erreur est survenue : ${error.message}`);
  }
}

export function withRetry(fn, retries = 3, delay = 1000) {
  return async (...args) => {
    let lastError;
    for (let i = 0; i <= retries; i++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error;
        if (i < retries) {
          logger.warn(`Retry ${i + 1}/${retries} for ${fn.name}`, { error: error.message });
          await new Promise(r => setTimeout(r, delay * (i + 1)));
        }
      }
    }
    throw lastError;
  };
}