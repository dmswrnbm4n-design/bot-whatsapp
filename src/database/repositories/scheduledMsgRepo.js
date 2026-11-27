import { db } from '../db.js';

export const scheduledMsgRepo = {
  async insert(item) {
    const rs = await db.execute({
      sql: `
        INSERT INTO scheduled_messages (chat_id, message, cron_expression, send_at)
        VALUES (?, ?, ?, ?)
      `,
      args: [item.chat_id, item.message, item.cron_expression, item.send_at]
    });
    return { ...item, id: rs.lastInsertRowid };
  },

  async getPending() {
    const rs = await db.execute(`
      SELECT * FROM scheduled_messages
      WHERE is_sent = 0 AND (send_at IS NULL OR send_at <= datetime('now'))
    `);
    return rs.rows || [];
  },

  async markSent(id) {
    await db.execute({
      sql: 'UPDATE scheduled_messages SET is_sent = 1 WHERE id = ?',
      args: [id]
    });
  },

  async getAll() {
    const rs = await db.execute('SELECT * FROM scheduled_messages ORDER BY created_at DESC');
    return rs.rows;
  },

  async delete(id) {
    await db.execute({
      sql: 'DELETE FROM scheduled_messages WHERE id = ?',
      args: [id]
    });
  },
};