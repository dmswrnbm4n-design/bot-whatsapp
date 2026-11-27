import { db } from '../db.js';

export const pollRepository = {
  async create(poll) {
    await db.execute({
      sql: `
        INSERT INTO polls (poll_id, creator_id, question, options, votes)
        VALUES (?, ?, ?, ?, ?)
      `,
      args: [poll.poll_id, poll.creator_id, poll.question, JSON.stringify(poll.options), JSON.stringify(poll.votes || {})]
    });
  },

  async getById(pollId) {
    const rs = await db.execute({
      sql: 'SELECT * FROM polls WHERE poll_id = ?',
      args: [pollId]
    });
    const row = rs.rows[0];
    if (!row) return null;
    return {
      ...row,
      options: JSON.parse(row.options),
      votes: JSON.parse(row.votes),
    };
  },

  async vote(pollId, userId, optionIndex) {
    const poll = await this.getById(pollId);
    if (!poll || !poll.is_active) return false;

    poll.votes[userId] = optionIndex;
    await db.execute({
      sql: 'UPDATE polls SET votes = ? WHERE poll_id = ?',
      args: [JSON.stringify(poll.votes), pollId]
    });
    return true;
  },

  async close(pollId) {
    await db.execute({
      sql: 'UPDATE polls SET is_active = 0 WHERE poll_id = ?',
      args: [pollId]
    });
  },

  async getActive() {
    const rs = await db.execute('SELECT * FROM polls WHERE is_active = 1');
    return rs.rows.map(r => ({
      ...r,
      options: JSON.parse(r.options),
      votes: JSON.parse(r.votes),
    }));
  },
};