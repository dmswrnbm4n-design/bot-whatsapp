import cron from 'node-cron';
import { reminderRepository } from '../database/repositories/reminderRepository.js';
import { scheduledMsgRepo } from '../database/repositories/scheduledMsgRepo.js';
import { logger } from '../utils/logger.js';

let sockInstance = null;

export const schedulerService = {
  init(sock) {
    sockInstance = sock;

    // Check reminders every 10 seconds
    cron.schedule('*/10 * * * * *', async () => {
      await this.checkReminders();
    });

    // Check scheduled messages every 30 seconds
    cron.schedule('*/30 * * * * *', async () => {
      await this.checkScheduledMessages();
    });

    logger.info('⏰ Scheduler service initialized');
  },

  async checkReminders() {
    if (!sockInstance) return;

    try {
      const due = await reminderRepository.getDueReminders();
      const reminders = Array.isArray(due) ? due : [];
      for (const reminder of reminders) {
        try {
          await sockInstance.sendMessage(reminder.chat_id, {
            text: `⏰ *RAPPEL !*\n━━━━━━━━━━━━━━━━━━━━\n💬 ${reminder.reminder_text}`,
          });
          reminderRepository.markSent(reminder.id);
          logger.info('Reminder sent', { id: reminder.id, chat: reminder.chat_id });
        } catch (err) {
          logger.error('Failed to send reminder', { id: reminder.id, error: err.message });
        }
      }
    } catch (err) {
      logger.error('Error in checkReminders', { error: err.message });
    }
  },

  async checkScheduledMessages() {
    if (!sockInstance) return;

    try {
      const pending = await scheduledMsgRepo.getPending();
      const messages = Array.isArray(pending) ? pending : [];
      for (const msg of messages) {
        try {
          await sockInstance.sendMessage(msg.chat_id, { text: msg.message });
          scheduledMsgRepo.markSent(msg.id);
          logger.info('Scheduled message sent', { id: msg.id, chat: msg.chat_id });
        } catch (err) {
          logger.error('Failed to send scheduled message', { id: msg.id, error: err.message });
        }
      }
    } catch (err) {
      logger.error('Error in checkScheduledMessages', { error: err.message });
    }
  },

  scheduleReminder(userId, chatId, text, remindAt) {
    return reminderRepository.insert({
      user_id: userId,
      chat_id: chatId,
      reminder_text: text,
      remind_at: remindAt,
    });
  },

  scheduleMessage(chatId, message, sendAt) {
    return scheduledMsgRepo.insert({
      chat_id: chatId,
      message,
      send_at: sendAt,
    });
  },
};