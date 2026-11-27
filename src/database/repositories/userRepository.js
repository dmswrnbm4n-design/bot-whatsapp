import { db } from '../db.js';

export const userRepository = {
  async upsert(user) {
    await db.execute({
      sql: `
        INSERT INTO users (id, phone, name, is_admin)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          phone = excluded.phone
      `,
      args: [user.id, user.phone || '', user.name || '', user.is_admin ? 1 : 0]
    });
  },

  async getById(id) {
    const rs = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ?',
      args: [id]
    });
    return rs.rows[0];
  },

  async getByPhone(phone) {
    const rs = await db.execute({
      sql: 'SELECT * FROM users WHERE phone = ?',
      args: [phone]
    });
    return rs.rows[0];
  },

  async setAdmin(id, isAdmin = true) {
    await db.execute({
      sql: 'UPDATE users SET is_admin = ? WHERE id = ?',
      args: [isAdmin ? 1 : 0, id]
    });
  },

  async setBanned(id, isBanned = true) {
    await db.execute({
      sql: 'UPDATE users SET is_banned = ? WHERE id = ?',
      args: [isBanned ? 1 : 0, id]
    });
  },

  async setMuted(id, isMuted = true) {
    await db.execute({
      sql: 'UPDATE users SET is_muted = ? WHERE id = ?',
      args: [isMuted ? 1 : 0, id]
    });
  },

  async isAdmin(id) {
    const rs = await db.execute({
      sql: 'SELECT is_admin FROM users WHERE id = ?',
      args: [id]
    });
    return rs.rows[0]?.is_admin === 1;
  },

  async isBanned(id) {
    const rs = await db.execute({
      sql: 'SELECT is_banned FROM users WHERE id = ?',
      args: [id]
    });
    return rs.rows[0]?.is_banned === 1;
  },

  async isMuted(id) {
    const rs = await db.execute({
      sql: 'SELECT is_muted FROM users WHERE id = ?',
      args: [id]
    });
    return rs.rows[0]?.is_muted === 1;
  },

  async getAll() {
    const rs = await db.execute('SELECT * FROM users ORDER BY created_at DESC');
    return rs.rows || [];
  },

  async getAllActive() {
    const rs = await db.execute('SELECT * FROM users WHERE is_banned = 0 ORDER BY created_at DESC');
    return rs.rows || [];
  },
};