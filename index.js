import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  downloadMediaMessage
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import pino from 'pino';
import sharp from 'sharp';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';

// ============================================================
// STOCKAGE LOCAL POUR ANTI-DELETE ET CONTACTS
// ============================================================
const DATA_DIR = './bot_data';
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const CONTACTS_FILE = path.join(DATA_DIR, 'contacts.json');

function loadJSON(file, fallback = {}) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch {}
  return fallback;
}

function saveJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Charger les données
let messageStore = loadJSON(MESSAGES_FILE, {});
let contactStore = loadJSON(CONTACTS_FILE, {});

// Sauvegarde périodique
setInterval(() => {
  saveJSON(MESSAGES_FILE, messageStore);
  saveJSON(CONTACTS_FILE, contactStore);
}, 30000);

// Nettoyage vieux messages (garde 7 jours)
setInterval(() => {
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;
  for (const chat in messageStore) {
    messageStore[chat] = messageStore[chat].filter(m => now - m.timestamp < week);
    if (messageStore[chat].length === 0) delete messageStore[chat];
  }
}, 60 * 60 * 1000);

// ============================================================
// HELPERS YT-DLP (Musique / Vidéos)
// ============================================================
function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    const child = execFile('yt-dlp', args, { timeout: 180000, maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) return reject(err);
      resolve(stdout.trim());
    });
  });
}

async function downloadAudio(query, outputPath) {
  // yt-dlp -x --audio-format mp3 -o "output.%(ext)s" "query"
  await runYtDlp([
    '-x', '--audio-format', 'mp3',
    '--audio-quality', '0',
    '-o', outputPath,
    query.startsWith('http') ? query : `ytsearch1:${query}`
  ]);
  return outputPath;
}

async function getVideoInfo(url) {
  const out = await runYtDlp(['-j', '--no-download', url]);
  return JSON.parse(out);
}

// ============================================================
// BOT PRINCIPAL
// ============================================================
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info');

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' })
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('\n--- SCANNE CE QR CODE AVEC WHATSAPP ---\n');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut);
      console.log('Connexion fermée. Reconnexion...', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅ BOT WHATSAPP CONNECTÉ AVEC SUCCÈS !');
    }
  });

  // ============================================================
  // GESTION MESSAGES (UPSERT + DELETE)
  // ============================================================
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message) continue;

      const from = msg.key.remoteJid;
      const isGroup = from.endsWith('@g.us');
      const sender = msg.key.participant || from;

      // --- STOCKER LE MESSAGE POUR ANTI-DELETE ---
      if (!messageStore[from]) messageStore[from] = [];
      messageStore[from].push({
        id: msg.key.id,
        sender,
        text: msg.message.conversation ||
              msg.message.extendedTextMessage?.text ||
              msg.message.imageMessage?.caption ||
              msg.message.videoMessage?.caption ||
              '[Média]',
        timestamp: Date.now(),
        type: Object.keys(msg.message)[0],
        fullMsg: msg
      });
      // Garde max 200 messages par chat
      if (messageStore[from].length > 200) messageStore[from].shift();

      // --- TRAITEMENT COMMANDES ---
      const body = msg.message.conversation ||
                   msg.message.extendedTextMessage?.text ||
                   msg.message.imageMessage?.caption ||
                   msg.message.videoMessage?.caption || '';

      if (!body.startsWith('.')) continue;

      const args = body.slice(1).trim().split(/ +/);
      const command = args.shift().toLowerCase();
      const argText = args.join(' ');

      console.log(`Commande : .${command} de ${from} | args: ${argText}`);

      // ============================================================
      // .vv - ANTI VUE UNIQUE
      // ============================================================
      if (command === 'vv' || command === 'viewonce') {
        try {
          const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
          if (!quotedMsg) {
            await sock.sendMessage(from, { text: '⚠️ Réponds à un message à vue unique (Photo/Vidéo) ou un statut avec `.vv` !' }, { quoted: msg });
            continue;
          }

          let targetMedia = quotedMsg.viewOnceMessage?.message ||
                            quotedMsg.viewOnceMessageV2?.message ||
                            quotedMsg.viewOnceMessageV2Extension?.message ||
                            quotedMsg;

          const isImage = targetMedia.imageMessage;
          const isVideo = targetMedia.videoMessage;
          const isAudio = targetMedia.audioMessage;

          if (!isImage && !isVideo && !isAudio) {
            await sock.sendMessage(from, { text: '❌ Pas un média à vue unique supporté.' }, { quoted: msg });
            continue;
          }

          await sock.sendMessage(from, { text: '🔄 Récupération du média verrouillé...' }, { quoted: msg });

          const buffer = await downloadMediaMessage(
            { message: targetMedia, key: msg.key },
            'buffer', {}, { logger: pino({ level: 'silent' }) }
          );

          if (isImage) {
            await sock.sendMessage(from, { image: buffer, caption: '🔓 *Média Vue Unique Déverrouillé !*' }, { quoted: msg });
          } else if (isVideo) {
            await sock.sendMessage(from, { video: buffer, caption: '🔓 *Vidéo Vue Unique Déverrouillée !*' }, { quoted: msg });
          } else if (isAudio) {
            await sock.sendMessage(from, { audio: buffer, mimetype: 'audio/mp4', ptt: true }, { quoted: msg });
          }
        } catch (error) {
          console.error('Erreur .vv :', error);
          await sock.sendMessage(from, { text: '❌ Échec. Média déjà ouvert ou expiré.' }, { quoted: msg });
        }
      }

      // ============================================================
      // .sticker / .s - CRÉER STICKER
      // ============================================================
      else if (command === 'sticker' || command === 's') {
        try {
          const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
          const imageMsg = msg.message.imageMessage || quotedMsg?.imageMessage;
          if (!imageMsg) {
            await sock.sendMessage(from, { text: '⚠️ Envoie/réponds à une photo avec `.sticker` !' }, { quoted: msg });
            continue;
          }
          const buffer = await downloadMediaMessage({ message: imageMsg }, 'buffer', {}, { logger: pino({ level: 'silent' }) });
          const stickerBuffer = await sharp(buffer)
            .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .toFormat('webp').toBuffer();
          await sock.sendMessage(from, { sticker: stickerBuffer }, { quoted: msg });
        } catch (err) {
          await sock.sendMessage(from, { text: '❌ Erreur création sticker.' }, { quoted: msg });
        }
      }

      // ============================================================
      // .music / .play - TÉLÉCHARGER MUSIQUE (MP3)
      // ============================================================
      else if (command === 'music' || command === 'play' || command === 'mp3') {
        if (!argText) {
          await sock.sendMessage(from, { text: '🎵 Usage : `.music <titre ou lien YouTube/SoundCloud>`\nEx: `.music The Weeknd Blinding Lights`' }, { quoted: msg });
          continue;
        }
        try {
          await sock.sendMessage(from, { text: `🔍 Recherche : "${argText}"...` }, { quoted: msg });
          const tempFile = path.join(DATA_DIR, `audio_${Date.now()}.mp3`);
          await downloadAudio(argText, tempFile);

          const stats = fs.statSync(tempFile);
          if (stats.size > 16 * 1024 * 1024) { // WhatsApp limite ~16MB pour audio
            fs.unlinkSync(tempFile);
            await sock.sendMessage(from, { text: '❌ Fichier trop gros (>16MB). Essaie un titre plus court.' }, { quoted: msg });
            continue;
          }

          await sock.sendMessage(from, { audio: fs.readFileSync(tempFile), mimetype: 'audio/mpeg', fileName: 'music.mp3' }, { quoted: msg });
          fs.unlinkSync(tempFile);
        } catch (err) {
          console.error('Erreur music :', err);
          await sock.sendMessage(from, { text: '❌ Échec téléchargement. Titre introuvable ou erreur réseau.' }, { quoted: msg });
        }
      }

      // ============================================================
      // .dl / .video - TÉLÉCHARGER VIDÉO (YouTube, TikTok, etc.)
      // ============================================================
      else if (command === 'dl' || command === 'video' || command === 'yt' || command === 'tt') {
        if (!argText || !argText.startsWith('http')) {
          await sock.sendMessage(from, { text: '📥 Usage : `.dl <lien YouTube/TikTok/Insta/FB>`' }, { quoted: msg });
          continue;
        }
        try {
          await sock.sendMessage(from, { text: '📥 Téléchargement vidéo en cours...' }, { quoted: msg });
          const tempFile = path.join(DATA_DIR, `video_${Date.now()}.mp4`);
          await runYtDlp([
            '-f', 'best[ext=mp4]/best',
            '-o', tempFile,
            argText
          ]);
          const stats = fs.statSync(tempFile);
          if (stats.size > 64 * 1024 * 1024) { // ~64MB limite WhatsApp vidéo
            fs.unlinkSync(tempFile);
            await sock.sendMessage(from, { text: '❌ Vidéo trop grosse (>64MB).' }, { quoted: msg });
            continue;
          }
          await sock.sendMessage(from, { video: fs.readFileSync(tempFile), mimetype: 'video/mp4', caption: '📥 *Vidéo téléchargée*' }, { quoted: msg });
          fs.unlinkSync(tempFile);
        } catch (err) {
          console.error('Erreur dl :', err);
          await sock.sendMessage(from, { text: '❌ Échec. Lien invalide ou vidéo non disponible.' }, { quoted: msg });
        }
      }

      // ============================================================
      // .addcontact - AJOUTER CONTACT DANS LE BOT
      // ============================================================
      else if (command === 'addcontact' || command === 'addc') {
        // Format: .addcontact Nom +33612345678
        // Ou en répondant à un message : .addcontact Nom
        let name = args[0];
        let number = args[1];

        const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!number && quotedMsg) {
          // Récupère le numéro du message cité
          const qFrom = quotedMsg.key?.remoteJid || quotedMsg.participant;
          if (qFrom) {
            number = qFrom.replace('@s.whatsapp.net', '').replace('@g.us', '');
            name = name || 'Contact';
          }
        }

        if (!name || !number) {
          await sock.sendMessage(from, { text: '📇 Usage : `.addcontact <Nom> <Numéro>`\nOu réponds à un message : `.addcontact <Nom>`' }, { quoted: msg });
          continue;
        }

        // Nettoie le numéro
        number = number.replace(/\D/g, '');
        if (!number.startsWith('33') && !number.startsWith('225') && !number.startsWith('223') && number.length === 9) {
          number = '33' + number; // France par défaut
        }

        contactStore[number] = { name, number, addedBy: from, date: Date.now() };
        saveJSON(CONTACTS_FILE, contactStore);
        await sock.sendMessage(from, { text: `✅ Contact sauvegardé : *${name}* → ${number}` }, { quoted: msg });
      }

      // ============================================================
      // .contacts / .listcontacts - VOIR CONTACTS
      // ============================================================
      else if (command === 'contacts' || command === 'listcontacts' || command === 'contactlist') {
        const entries = Object.values(contactStore);
        if (entries.length === 0) {
          await sock.sendMessage(from, { text: '📭 Aucun contact enregistré. Utilise `.addcontact Nom Numéro`' }, { quoted: msg });
          continue;
        }
        let text = '📇 *Contacts du bot :*\n\n';
        entries.forEach((c, i) => {
          text += `${i + 1}. ${c.name} — ${c.number}\n`;
        });
        await sock.sendMessage(from, { text }, { quoted: msg });
      }

      // ============================================================
      // .delcontact - SUPPRIMER CONTACT
      // ============================================================
      else if (command === 'delcontact' || command === 'rmcontact') {
        const number = args[0]?.replace(/\D/g, '');
        if (!number || !contactStore[number]) {
          await sock.sendMessage(from, { text: '❌ Contact introuvable. Utilise `.contacts` pour voir la liste.' }, { quoted: msg });
          continue;
        }
        const name = contactStore[number].name;
        delete contactStore[number];
        saveJSON(CONTACTS_FILE, contactStore);
        await sock.sendMessage(from, { text: `🗑 Contact *${name}* supprimé.` }, { quoted: msg });
      }

      // ============================================================
      // .antidelete / .deleted - VOIR MESSAGES SUPPRIMÉS
      // ============================================================
      else if (command === 'antidelete' || command === 'deleted' || command === 'delmsg') {
        const chatMsgs = messageStore[from] || [];
        if (chatMsgs.length === 0) {
          await sock.sendMessage(from, { text: '📭 Aucun message en mémoire pour cette discussion.' }, { quoted: msg });
          continue;
        }
        // Affiche les 10 derniers messages stockés
        const recent = chatMsgs.slice(-10).reverse();
        let text = '🗂 *Derniers messages en mémoire (anti-delete) :*\n\n';
        recent.forEach(m => {
          const time = new Date(m.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          const senderName = m.sender.split('@')[0];
          text += `• [${time}] ${senderName}: ${m.text.slice(0, 100)}\n`;
        });
        await sock.sendMessage(from, { text }, { quoted: msg });
      }

      // ============================================================
      // .ping / .menu / .help
      // ============================================================
      else if (command === 'ping') {
        await sock.sendMessage(from, { text: '🏓 Pong ! Bot 100% actif.' }, { quoted: msg });
      }

      else if (command === 'help' || command === 'menu') {
        const menuText = `🤖 *BOT WHATSAPP — COMMANDES*

🔓 *Médias & Vue Unique*
• *.vv* — Réponds à vue unique/statut → débloque
• *.sticker* / *.s* — Photo → Sticker

🎵 *Musique & Vidéos*
• *.music <titre/lien>* — Télécharge MP3 (YouTube, SoundCloud)
• *.dl <lien>* — Télécharge vidéo (YouTube, TikTok, Insta, FB, etc.)

📇 *Contacts (stockage bot)*
• *.addcontact <Nom> <Numéro>* — Sauvegarde un contact
• *.addcontact <Nom>* (en répondant) — Sauvegarde l'expéditeur
• *.contacts* — Liste tous les contacts
• *.delcontact <Numéro>* — Supprime un contact

🗂 *Anti-Delete*
• *.antidelete* / *.deleted* — Voir derniers messages stockés (même supprimés)

⚙️ *Autres*
• *.ping* — Test bot
• *.menu* / *.help* — Cette aide`;

        await sock.sendMessage(from, { text: menuText }, { quoted: msg });
      }
    }
  });

  // ============================================================
  // ANTI-DELETE : DÉTECTER SUPPRESSION MESSAGE
  // ============================================================
  sock.ev.on('messages.update', async (updates) => {
    // Debug: log la structure pour comprendre
    console.log('messages.update received:', JSON.stringify(updates, null, 2).slice(0, 500));

    // Gère différents formats possibles
    let updateList = [];
    if (Array.isArray(updates)) {
      updateList = updates;
    } else if (updates && typeof updates === 'object') {
      // Peut être { updates: [...] } ou direct
      updateList = updates.updates || [updates];
    }

    for (const item of updateList) {
      if (!item || typeof item !== 'object') continue;

      // Essaie différents noms de propriétés
      const key = item.key || item.messageKey;
      const update = item.update || item.message || item;

      if (!key || !update) continue;

      // messageStubType 36 = "Delete for everyone", 43 = "Delete for me"
      if (update.messageStubType === 36 || update.messageStubType === 43) {
        const from = key.remoteJid;
        const msgId = key.id;
        const stored = (messageStore[from] || []).find(m => m.id === msgId);
        if (stored) {
          const senderName = stored.sender.split('@')[0];
          const text = stored.text;
          const time = new Date(stored.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          const alert = `🗑 *Message supprimé détecté !*\n\n👤 *De :* ${senderName}\n🕐 *À :* ${time}\n💬 *Contenu :*\n${text}`;
          await sock.sendMessage(from, { text: alert });
        }
      }
    }
  });
}

startBot();