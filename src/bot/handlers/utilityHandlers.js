import { translationService } from '../../services/translationService.js';
import { weatherService } from '../../services/weatherService.js';
import { qrService } from '../../services/qrService.js';
import { shortenService } from '../../services/shortenService.js';

export const utilityHandlers = {
  async translate(sock, msg, from, sender, args) {
    if (args.length < 2) {
      await sock.sendMessage(from, {
        text: '🌐 Usage : `.translate <lang> <texte>` ou `.tr <lang> <texte>`\n\nExemples :\n• `.tr en Bonjour comment ça va ?`\n• `.translate es Hola mundo`\n\nLangues courantes : fr, en, es, de, it, pt, ru, zh, ja, ko, ar, nl, pl, tr',
      }, { quoted: msg });
      return;
    }

    const targetLang = args[0];
    const text = args.slice(1).join(' ');

    await sock.sendMessage(from, { text: '🔄 Traduction en cours...' }, { quoted: msg });

    const translated = await translationService.translate(text, targetLang);

    if (translated.startsWith('❌')) {
      await sock.sendMessage(from, { text: translated }, { quoted: msg });
      return;
    }

    const output = translationService.formatOutput(text, translated, targetLang);
    await sock.sendMessage(from, { text: output }, { quoted: msg });
  },

  async weather(sock, msg, from, sender, args) {
    if (!args.length) {
      await sock.sendMessage(from, {
        text: '🌤 Usage : `.weather <ville>` ou `.meteo <ville>`\nEx: `.weather Paris` ou `.meteo New York,US`',
      }, { quoted: msg });
      return;
    }

    const city = args.join(' ');
    await sock.sendMessage(from, { text: '🔍 Recherche météo...' }, { quoted: msg });

    const weather = await weatherService.getWeather(city);
    await sock.sendMessage(from, { text: weather }, { quoted: msg });
  },

  async qr(sock, msg, from, sender, args) {
    if (!args.length) {
      await sock.sendMessage(from, {
        text: '📱 Usage : `.qr <texte ou URL>`\nEx: `.qr https://github.com` ou `.qr Mon texte secret`',
      }, { quoted: msg });
      return;
    }

    const text = args.join(' ');

    try {
      await sock.sendMessage(from, { text: '📱 Génération du QR code...' }, { quoted: msg });
      const buffer = await qrService.generate(text);
      await sock.sendMessage(from, { image: buffer, caption: `📱 *QR Code généré pour :*\n${text}` }, { quoted: msg });
    } catch (error) {
      await sock.sendMessage(from, { text: `❌ Erreur : ${error.message}` }, { quoted: msg });
    }
  },

  async shorten(sock, msg, from, sender, args) {
    if (!args.length) {
      await sock.sendMessage(from, {
        text: '🔗 Usage : `.shorten <URL>` ou `.short <URL>`\nEx: `.short https://github.com/user/repo/very/long/path`',
      }, { quoted: msg });
      return;
    }

    const url = args[0];
    await sock.sendMessage(from, { text: '🔗 Raccourcissement...' }, { quoted: msg });

    try {
      const shortUrl = await shortenService.shorten(url);
      await sock.sendMessage(from, {
        text: `✅ *URL raccourcie !*
━━━━━━━━━━━━━━━━━━━━
🔗 *Originale :* ${url}
✂️ *Courte :* ${shortUrl}`,
      }, { quoted: msg });
    } catch (error) {
      await sock.sendMessage(from, { text: `❌ Erreur : ${error.message}` }, { quoted: msg });
    }
  },
};