import { aiHandlers } from './handlers/aiHandlers.js';
import { utilityHandlers } from './handlers/utilityHandlers.js';
import { interactiveHandlers } from './handlers/interactiveHandlers.js';
import { adminHandlers } from './handlers/adminHandlers.js';
import { generalHandlers } from './handlers/generalHandlers.js';

const handlers = {
  // AI
  ai: aiHandlers.ai,
  gpt: aiHandlers.ai,
  chat: aiHandlers.chat,

  // Utility
  translate: utilityHandlers.translate,
  tr: utilityHandlers.translate,
  weather: utilityHandlers.weather,
  meteo: utilityHandlers.weather,
  qr: utilityHandlers.qr,
  shorten: utilityHandlers.shorten,
  short: utilityHandlers.shorten,

  // Interactive
  remind: interactiveHandlers.remind,
  rappel: interactiveHandlers.remind,
  poll: interactiveHandlers.poll,
  sondage: interactiveHandlers.poll,

  // Admin
  ban: adminHandlers.ban,
  unban: adminHandlers.unban,
  mute: adminHandlers.mute,
  unmute: adminHandlers.unmute,
  broadcast: adminHandlers.broadcast,

  // General (existing commands will be migrated here)
  ping: generalHandlers.ping,
  help: generalHandlers.help,
  menu: generalHandlers.help,

  // Media (to be migrated from index.js)
  vv: generalHandlers.viewOnce,
  viewonce: generalHandlers.viewOnce,
  sticker: generalHandlers.sticker,
  s: generalHandlers.sticker,
  music: generalHandlers.music,
  play: generalHandlers.music,
  mp3: generalHandlers.music,
  dl: generalHandlers.video,
  video: generalHandlers.video,
  yt: generalHandlers.video,
  tt: generalHandlers.video,

  // Contacts
  addcontact: generalHandlers.addContact,
  addc: generalHandlers.addContact,
  contacts: generalHandlers.listContacts,
  listcontacts: generalHandlers.listContacts,
  contactlist: generalHandlers.listContacts,
  delcontact: generalHandlers.deleteContact,
  rmcontact: generalHandlers.deleteContact,

  // Anti-delete
  antidelete: generalHandlers.antiDelete,
  deleted: generalHandlers.antiDelete,
  delmsg: generalHandlers.antiDelete,
};

export function routeCommand(command, ...args) {
  const handler = handlers[command.toLowerCase()];
  if (!handler) return null;
  return handler(...args);
}

export function getHelpText() {
  return `🤖 *BOT WHATSAPP v2.0 — COMMANDES*

🔓 *Médias & Vue Unique*
• *.vv* / *.viewonce* — Réponds à vue unique/statut → débloque
• *.sticker* / *.s* — Photo → Sticker

🎵 *Musique & Vidéos*
• *.music* / *.play* <titre/lien> — Télécharge MP3 (YouTube, SoundCloud)
• *.dl* / *.video* <lien> — Télécharge vidéo (YouTube, TikTok, Insta, FB)

🤖 *Intelligence Artificielle*
• *.ai* / *.gpt* / *.chat* <question> — Discute avec l'IA
• *.ai clear* — Efface la mémoire de conversation

🌍 *Utilitaires*
• *.translate* / *.tr* <lang> <texte> — Traduit (ex: .tr en Bonjour)
• *.weather* / *.meteo* <ville> — Météo en temps réel
• *.qr* <texte> — Génère un QR code
• *.shorten* / *.short* <url> — Raccourcit une URL

📊 *Interactif*
• *.remind* / *.rappel* <durée> <texte> — Rappel (ex: .remind 10m Prendre pause)
• *.poll* / *.sondage* "Question" | "Opt1" | "Opt2" — Crée un sondage

📇 *Contacts (stockage bot)*
• *.addcontact* <Nom> <Numéro> — Sauvegarde un contact
• *.addcontact* <Nom> (en répondant) — Sauvegarde l'expéditeur
• *.contacts* — Liste tous les contacts
• *.delcontact* <Numéro> — Supprime un contact

🗂 *Anti-Delete*
• *.antidelete* / *.deleted* — Voir derniers messages stockés

🛡️ *Admin uniquement*
• *.ban* <numéro> / *.unban* <numéro> — Bannir/Débannir
• *.mute* <numéro> / *.unmute* <numéro> — Rendre muet
• *.broadcast* <message> — Envoyer à tous les contacts

⚙️ *Autres*
• *.ping* — Test bot
• *.menu* / *.help* — Cette aide

💡 *Exemples :*
• \`.ai Explique la relativité simplement\`
• \`.tr en Bonjour tout le monde\`
• \`.weather Paris\`
• \`.remind 1h Réunion importante\`
• \`.poll "Où manger ?" | "Pizza" | "Sushi" | "Burger"\``;
}