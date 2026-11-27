import axios from 'axios';
import { logger } from '../utils/logger.js';

// Using LibreTranslate free API (no key needed, but rate limited)
const LIBRETRANSLATE_URL = 'https://libretranslate.de/translate';

const LANG_CODES = {
  fr: 'fr', en: 'en', es: 'es', de: 'de', it: 'it', pt: 'pt',
  ru: 'ru', zh: 'zh', ja: 'ja', ko: 'ko', ar: 'ar', hi: 'hi',
  nl: 'nl', pl: 'pl', tr: 'tr', sv: 'sv', da: 'da', no: 'no',
  fi: 'fi', cs: 'cs', hu: 'hu', ro: 'ro', bg: 'bg', hr: 'hr',
  sk: 'sk', sl: 'sl', et: 'et', lv: 'lv', lt: 'lt', mt: 'mt',
  el: 'el', he: 'he', th: 'th', vi: 'vi', id: 'id', ms: 'ms',
};

export const translationService = {
  async translate(text, targetLang = 'fr', sourceLang = 'auto') {
    const target = LANG_CODES[targetLang.toLowerCase()] || targetLang;
    const source = sourceLang === 'auto' ? 'auto' : (LANG_CODES[sourceLang.toLowerCase()] || sourceLang);

    try {
      const response = await axios.post(LIBRETRANSLATE_URL, {
        q: text,
        source,
        target,
        format: 'text',
      }, { timeout: 15000 });

      return response.data.translatedText;
    } catch (error) {
      logger.error('Translation Error:', { error: error?.response?.data || error?.message });
      return `❌ Erreur traduction : ${error?.response?.data?.error || error.message}`;
    }
  },

  getSupportedLanguages() {
    return Object.keys(LANG_CODES);
  },

  formatOutput(original, translated, targetLang) {
    return `🌐 *Traduction → ${targetLang.toUpperCase()}*
━━━━━━━━━━━━━━━━━━━━
📝 *Original :*
${original}

🔄 *Traduit :*
${translated}`;
  },
};