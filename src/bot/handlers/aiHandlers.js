import { aiService } from '../../services/aiService.js';
import { logger } from '../../utils/logger.js';

export const aiHandlers = {
  async ai(sock, msg, from, sender, args) {
    if (!args.length) {
      await sock.sendMessage(from, {
        text: '🤖 Usage : `.ai <votre question>`\nEx: `.ai Explique la photosynthèse`\n\nCommandes :\n• `.ai clear` — Efface la mémoire\n• `.gpt` / `.chat` — Alias',
      }, { quoted: msg });
      return;
    }

    if (args[0].toLowerCase() === 'clear') {
      aiService.clearMemory(sender);
      await sock.sendMessage(from, { text: '🧹 Mémoire de conversation effacée !' }, { quoted: msg });
      return;
    }

    const prompt = args.join(' ');
    await sock.sendMessage(from, { text: '🤔 Réflexion en cours...' }, { quoted: msg });

    const reply = await aiService.chat(sender, prompt);
    await sock.sendMessage(from, { text: reply }, { quoted: msg });
  },

  async chat(sock, msg, from, sender, args) {
    return aiHandlers.ai(sock, msg, from, sender, args);
  },
};