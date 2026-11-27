import axios from 'axios';
import { logger } from '../utils/logger.js';

export const shortenService = {
  async shorten(url) {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    try {
      // Using free TinyURL API
      const response = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, {
        timeout: 10000,
      });

      return response.data;
    } catch (error) {
      logger.error('URL Shortener Error:', { error: error.message });
      throw new Error(`Échec raccourcissement : ${error.message}`);
    }
  },
};