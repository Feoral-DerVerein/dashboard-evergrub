import { useState, useEffect } from 'react';
import { notificationService } from '@/services/notificationService';
import { useAuth } from '@/context/AuthContext';

export function useNotifications() {
    const { user } = useAuth();
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Check current permission status
        if ('Notification' in window) {
            setPermission(Notification.permission);
        }

        // Setup foreground listener
        notificationService.setupForegroundListener();
    }, []);

    const requestPermission = async () => {
        setLoading(true);
        try {
            const granted = await notificationService.requestPermission();

            if (granted) {
                setPermission('granted');

                // Get and save FCM token
                const fcmToken = await notificationService.getToken();
                if (fcmToken && user?.uid) {
                    await notificationService.saveToken(user.uid, fcmToken);
                    setToken(fcmToken);
                }
            } else {
                setPermission(Notification.permission);
            }
        } catch (error) {
            console.error('Error requesting permission:', error);
        } finally {
            setLoading(false);
        }
    };

    const sendTestNotification = async () => {
        await notificationService.sendTestNotification();
    };

    return {
        permission,
        token,
        loading,
        requestPermission,
        sendTestNotification,
        isSupported: 'Notification' in window,
    };
}
