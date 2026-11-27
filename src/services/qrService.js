import QRCode from 'qrcode';
import { logger } from '../utils/logger.js';
import fs from 'fs';
import path from 'path';

const QR_SAVE_DIR = path.join(process.cwd(), 'public', 'qr');

export const qrService = {
  async generate(text, options = {}) {
    try {
      const opts = {
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
        ...options,
      };

      const buffer = await QRCode.toBuffer(text, opts);
      return buffer;
    } catch (error) {
      logger.error('QR Generation Error:', { error: error.message });
      throw new Error(`Échec génération QR : ${error.message}`);
    }
  },

  async generateDataURL(text, options = {}) {
    try {
      const opts = {
        width: 300,
        margin: 2,
        color: { dark: '#000000', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
        ...options,
      };

      return await QRCode.toDataURL(text, opts);
    } catch (error) {
      logger.error('QR DataURL Error:', { error: error.message });
      throw error;
    }
  },

  async saveAsFile(text, filename = 'whatsapp-qr.png', options = {}) {
    try {
      if (!fs.existsSync(QR_SAVE_DIR)) {
        fs.mkdirSync(QR_SAVE_DIR, { recursive: true });
      }
      const buffer = await this.generate(text, options);
      const filepath = path.join(QR_SAVE_DIR, filename);
      fs.writeFileSync(filepath, buffer);
      logger.info('QR code saved', { filepath });
      return filepath;
    } catch (error) {
      logger.error('QR Save Error:', { error: error.message });
      throw error;
    }
  },
};