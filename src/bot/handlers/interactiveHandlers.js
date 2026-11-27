import { schedulerService } from '../../services/schedulerService.js';
import { pollRepository } from '../../database/repositories/pollRepository.js';
import { logger } from '../../utils/logger.js';

function parseDuration(str) {
  const match = str.match(/^(\d+)([smhd])$/);
  if (!match) return null;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return Date.now() + value * multipliers[unit];
}

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}j ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}min`;
  if (minutes > 0) return `${minutes}min ${seconds % 60}s`;
  return `${seconds}s`;
}

export const interactiveHandlers = {
  async remind(sock, msg, from, sender, args) {
    if (args.length < 2) {
      await sock.sendMessage(from, {
        text: '⏰ Usage : `.remind <durée> <texte>` ou `.rappel <durée> <texte>`\n\nDurées supportées :\n• `10s` (secondes)\n• `5m` (minutes)\n• `2h` (heures)\n• `1d` (jours)\n\nExemples :\n• `.remind 10m Prendre une pause`\n• `.rappel 1h Réunion équipe`\n• `.remind 30s Test rapide`',
      }, { quoted: msg });
      return;
    }

    const durationStr = args[0];
    const remindAt = parseDuration(durationStr);

    if (!remindAt) {
      await sock.sendMessage(from, { text: '❌ Format de durée invalide. Utilise : 10s, 5m, 2h, 1d' }, { quoted: msg });
      return;
    }

    const text = args.slice(1).join(' ');

    try {
      schedulerService.scheduleReminder(sender, from, text, new Date(remindAt).toISOString().slice(0, 19).replace('T', ' '));

      const waitTime = remindAt - Date.now();
      await sock.sendMessage(from, {
        text: `✅ *Rappel programmé !*
━━━━━━━━━━━━━━━━━━━━
⏰ *Dans :* ${formatDuration(waitTime)}
💬 *Message :* ${text}`,
      }, { quoted: msg });
    } catch (error) {
      logger.error('Remind error:', { error: error.message });
      await sock.sendMessage(from, { text: `❌ Erreur : ${error.message}` }, { quoted: msg });
    }
  },

  async poll(sock, msg, from, sender, args) {
    const fullText = args.join(' ');
    const parts = fullText.split('|').map(p => p.trim()).filter(Boolean);

    if (parts.length < 3) {
      await sock.sendMessage(from, {
        text: '📊 Usage : `.poll "Question" | "Option 1" | "Option 2" [...]`\n\nExemple :\n`.poll "Où manger ce midi ?" | "Pizza 🍕" | "Sushi 🍣" | "Burger 🍔" | "Salade 🥗"`\n\nLe sondage sera affiché avec les numéros pour voter.',
      }, { quoted: msg });
      return;
    }

    const question = parts[0];
    const options = parts.slice(1);

    if (options.length > 10) {
      await sock.sendMessage(from, { text: '❌ Maximum 10 options par sondage.' }, { quoted: msg });
      return;
    }

    const pollId = `poll_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    pollRepository.create({
      poll_id: pollId,
      creator_id: sender,
      question,
      options,
      votes: {},
    });

    let pollText = `📊 *SONDAGE*
━━━━━━━━━━━━━━━━━━━━
❓ *${question}*

`;

    options.forEach((opt, i) => {
      pollText += `${i + 1}. ${opt}\n`;
    });

    pollText += `\n🗳 *Vote :* Réponds avec le numéro (ex: \`1\`, \`2\`...)`;
    pollText += `\n📈 *Résultats :* \`.poll result ${pollId}\``;

    await sock.sendMessage(from, { text: pollText }, { quoted: msg });
  },
};