import AsyncStorage from '@react-native-async-storage/async-storage';
import { Reminder } from '../types';

const KEYS = {
    REMINDERS: 'intouch_reminders',
};

export const StorageService = {
    async getReminders(): Promise<Reminder[]> {
        try {
            const jsonValue = await AsyncStorage.getItem(KEYS.REMINDERS);
            return jsonValue != null ? JSON.parse(jsonValue) : [];
        } catch (e) {
            console.error('Failed to fetch reminders', e);
            return [];
        }
    },

    async saveReminder(reminder: Reminder): Promise<void> {
        try {
            const current = await this.getReminders();
            // Check if already exists, update if so
            const index = current.findIndex(r => r.contactId === reminder.contactId);
            let updated = [...current];
            if (index >= 0) {
                updated[index] = reminder;
            } else {
                updated.push(reminder);
            }
            await AsyncStorage.setItem(KEYS.REMINDERS, JSON.stringify(updated));
        } catch (e) {
            console.error('Failed to save reminder', e);
        }
    },

    async deleteReminder(reminderId: string): Promise<void> {
        try {
            const current = await this.getReminders();
            const updated = current.filter(r => r.id !== reminderId);
            await AsyncStorage.setItem(KEYS.REMINDERS, JSON.stringify(updated));
        } catch (e) {
            console.error('Failed to delete reminder', e);
        }
    },

    async clearAll(): Promise<void> {
        try {
            await AsyncStorage.removeItem(KEYS.REMINDERS);
        } catch (e) {
            console.error("Failed to clear", e);
        }
    }
};
