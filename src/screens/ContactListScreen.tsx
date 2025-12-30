import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import * as Contacts from 'expo-contacts';
import { useNavigation } from '@react-navigation/native';
import { StorageService } from '../utils/StorageService';
import { ContactItem, Reminder } from '../types';

export default function ContactListScreen() {
    const [contacts, setContacts] = useState<Contacts.Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const navigation = useNavigation();

    useEffect(() => {
        (async () => {
            const { status } = await Contacts.requestPermissionsAsync();
            if (status === 'granted') {
                const { data } = await Contacts.getContactsAsync({
                    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Image],
                    sort: Contacts.SortTypes.FirstName
                });

                if (data.length > 0) {
                    setContacts(data);
                }
            } else {
                Alert.alert('Permission denied', 'We need access to your contacts to set reminders.');
            }
            setLoading(false);
        })();
    }, []);

    const handleSelectContact = async (contact: Contacts.Contact) => {
        // Default to 'weekly' for now, can add a modal later
        const c = contact as any;
        const newReminder: Reminder = {
            id: Date.now().toString(),
            contactId: c.id || '',
            contactName: c.name,
            frequency: 'weekly',
            lastContacted: null,
            nextDuel: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            imageUri: c.image?.uri
        };

        await StorageService.saveReminder(newReminder);
        Alert.alert('Success', `Added ${c.name} to your list!`);
        navigation.goBack();
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <FlatList
                data={contacts}
                keyExtractor={(item) => (item as any).id || item.name}
                renderItem={({ item }) => (
                    <TouchableOpacity style={styles.item} onPress={() => handleSelectContact(item)}>
                        <Text style={styles.name}>{item.name}</Text>
                        {item.phoneNumbers && item.phoneNumbers.length > 0 && (
                            <Text style={styles.phone}>{item.phoneNumbers[0].number}</Text>
                        )}
                    </TouchableOpacity>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    item: {
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    name: {
        fontSize: 18,
        fontWeight: '500',
    },
    phone: {
        fontSize: 14,
        color: '#888',
        marginTop: 4,
    },
});
