import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert, Platform } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Notifications from 'expo-notifications';
import { StorageService } from '../utils/StorageService';
import { Reminder } from '../types';
import { Button } from 'react-native'; // Temporary for Add button

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

type RootStackParamList = {
    Home: undefined;
    ContactList: undefined;
};

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
    const navigation = useNavigation<HomeScreenNavigationProp>();
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        (async () => {
            const { status } = await Notifications.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission needed', 'Enable notifications to get reminders.');
            }
        })();
    }, []);

    const loadReminders = useCallback(async () => {
        setLoading(true);
        const data = await StorageService.getReminders();
        // Sort by nextDue
        data.sort((a, b) => new Date(a.nextDuel).getTime() - new Date(b.nextDuel).getTime());
        setReminders(data);
        setLoading(false);
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadReminders();
        }, [loadReminders])
    );

    const handleContacted = async (reminder: Reminder) => {
        const now = new Date();
        // Calculate next due date based on frequency (Weekly default)
        const nextDue = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        const updated: Reminder = {
            ...reminder,
            lastContacted: now.toISOString(),
            nextDuel: nextDue.toISOString()
        };

        await StorageService.saveReminder(updated);

        // Cancel old notifications for this contact if possible (not tracking IDs yet, so just schedule new one)
        await Notifications.scheduleNotificationAsync({
            content: {
                title: "Time to reach out!",
                body: `It's been a while since you talked to ${reminder.contactName}.`,
                sound: true,
            },
            trigger: {
                seconds: 7 * 24 * 60 * 60, // 7 days
            } as any, // Cast to any because trigger types can be tricky
        });

        loadReminders();
    };

    const getStatusColor = (isoDate: string) => {
        const due = new Date(isoDate).getTime();
        const now = Date.now();
        const diffDays = (due - now) / (1000 * 60 * 60 * 24);

        if (diffDays < 0) return '#ff4d4d'; // Red (Overdue)
        if (diffDays < 3) return '#ffa500'; // Orange (Due soon)
        return '#4caf50'; // Green (Good)
    };

    const renderItem = ({ item }: { item: Reminder }) => (
        <View style={styles.card}>
            <View style={[styles.indicator, { backgroundColor: getStatusColor(item.nextDuel) }]} />
            <View style={styles.cardContent}>
                <Text style={styles.contactName}>{item.contactName}</Text>
                <Text style={styles.frequency}>{item.frequency} - Due: {new Date(item.nextDuel).toLocaleDateString()}</Text>
            </View>
            <TouchableOpacity style={styles.actionButton} onPress={() => handleContacted(item)}>
                <Text style={styles.actionText}>Active</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            <FlatList
                data={reminders}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                refreshControl={<RefreshControl refreshing={loading} onRefresh={loadReminders} />}
                ListHeaderComponent={
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Upcoming</Text>
                        <Button title="+" onPress={() => navigation.navigate('ContactList')} />
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No contacts tracked yet.</Text>
                        <Button title="Add Your First Contact" onPress={() => navigation.navigate('ContactList')} />
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        paddingTop: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    card: {
        flexDirection: 'row',
        backgroundColor: 'white',
        marginHorizontal: 15,
        marginBottom: 10,
        borderRadius: 10,
        overflow: 'hidden',
        elevation: 2,
        alignItems: 'center',
    },
    indicator: {
        width: 10,
        height: '100%',
    },
    cardContent: {
        flex: 1,
        padding: 15,
    },
    contactName: {
        fontSize: 18,
        fontWeight: '600',
    },
    frequency: {
        color: '#666',
        marginTop: 5,
    },
    actionButton: {
        padding: 15,
        backgroundColor: '#e6f7ff',
        height: '100%',
        justifyContent: 'center',
    },
    actionText: {
        color: '#007aff',
        fontWeight: '600',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        marginBottom: 20,
        fontSize: 16,
        color: '#888',
    },
});
