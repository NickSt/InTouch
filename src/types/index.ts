export interface ContactItem {
    id: string;
    name: string;
    phoneNumbers?: { number: string; label: string }[];
    imageAvailable?: boolean;
    image?: { uri: string };
}

export type Frequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly';

export interface Reminder {
    id: string;
    contactId: string;
    contactName: string;
    frequency: Frequency;
    lastContacted: string | null; // ISO date string
    nextDuel: string; // ISO date string
    imageUri?: string;
}
