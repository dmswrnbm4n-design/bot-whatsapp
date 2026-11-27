import { db } from '../db.js';

export const messageRepository = {
  async insert(message) {
    try {
      await db.execute({
        sql: `
          INSERT INTO messages (message_id, chat_id, sender_id, sender_name, content, media_type, direction)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        args: [message.message_id, message.chat_id, message.sender_id, message.sender_name, message.content, message.media_type, message.direction]
      });
    } catch (err) {
      // Ignore duplicate message_id (race condition on reconnect)
      if (!err.code?.includes('UNIQUE') && !err.rawCode?.toString().includes('2067')) {
        throw err;
      }
    }
  },

  async getByChat(chatId, limit = 50) {
    const rs = await db.execute({
      sql: `
        SELECT * FROM messages
        WHERE chat_id = ?
        ORDER BY timestamp DESC
        LIMIT ?
      `,
      args: [chatId, limit]
    });
    return rs.rows || [];
  },

  async getById(messageId) {
    const rs = await db.execute({
      sql: 'SELECT * FROM messages WHERE message_id = ?',
      args: [messageId]
    });
    return rs.rows[0];
  },

  async getDeletedMessage(chatId, messageId) {
    const rs = await db.execute({
      sql: `
        SELECT * FROM messages
        WHERE chat_id = ? AND message_id = ?
      `,
      args: [chatId, messageId]
    });
    return rs.rows[0];
  },

  async getRecent(limit = 100) {
    const rs = await db.execute({
      sql: `
        SELECT * FROM messages
        ORDER BY timestamp DESC
        LIMIT ?
      `,
      args: [limit]
    });
    return rs.rows || [];
  },

  async countByChat(chatId) {
    const rs = await db.execute({
      sql: 'SELECT COUNT(*) as count FROM messages WHERE chat_id = ?',
      args: [chatId]
    });
    return rs.rows[0]?.count || 0;
  },

  async countTotal() {
    const rs = await db.execute('SELECT COUNT(*) as count FROM messages');
    return rs.rows[0]?.count || 0;
  },

  async cleanupOld(days = 7) {
    const rs = await db.execute({
      sql: `
        DELETE FROM messages
        WHERE timestamp < datetime('now', ? || ' days')
      `,
      args: [`-${days}`]
    });
    return rs.rowsAffected;
  },
};