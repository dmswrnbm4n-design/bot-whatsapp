import { db } from '../db.js';

export const reminderRepository = {
  async insert(reminder) {
    const rs = await db.execute({
      sql: `
        INSERT INTO reminders (user_id, chat_id, reminder_text, remind_at)
        VALUES (?, ?, ?, ?)
      `,
      args: [reminder.user_id, reminder.chat_id, reminder.reminder_text, reminder.remind_at]
    });
    return { ...reminder, id: rs.lastInsertRowid };
  },

  async getDueReminders() {
    const rs = await db.execute(`
      SELECT * FROM reminders
      WHERE is_sent = 0 AND remind_at <= datetime('now')
      ORDER BY remind_at ASC
    `);
    return rs.rows || [];
  },

  async markSent(id) {
    await db.execute({
      sql: 'UPDATE reminders SET is_sent = 1 WHERE id = ?',
      args: [id]
    });
  },

  async getByUser(userId) {
    const rs = await db.execute({
      sql: `
        SELECT * FROM reminders
        WHERE user_id = ?
        ORDER BY remind_at DESC
      `,
      args: [userId]
    });
    return rs.rows;
  },

  async getPendingByChat(chatId) {
    const rs = await db.execute({
      sql: `
        SELECT * FROM reminders
        WHERE chat_id = ? AND is_sent = 0
        ORDER BY remind_at ASC
      `,
      args: [chatId]
    });
    return rs.rows;
  },

  async delete(id) {
    await db.execute({
      sql: 'DELETE FROM reminders WHERE id = ?',
      args: [id]
    });
  },
};