import { messaging } from '@/lib/firebase';
import { getToken, onMessage } from 'firebase/messaging';
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, query, where, getDocs, doc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';

export interface PushNotification {
  title: string;
  body: string;
  icon?: string;
  data?: {
    route?: string;
    productId?: string;
    action?: string;
    priority?: 'urgent' | 'warning' | 'info';
  };
}

/**
 * NotificationService - Firebase Cloud Messaging management
 * 
 * @class NotificationService
 * 
 * @description
 * Handles push notification permissions, FCM token registration,
 * and sending notifications to users.
 * 
 * @responsibilities
 * - Request notification permissions from user
 * - Register and manage FCM tokens
 * - Send push notifications
 * - Handle foreground message reception
 * 
 * @example
 * ```typescript
 * import { notificationService } from '@/services/notificationService';
 * 
 * // Request permission and get token
 * const granted = await notificationService.requestPermission();
 * if (granted) {
 *   const token = await notificationService.getToken();
 *   await notificationService.saveToken(userId, token);
 * }
 * ```
 */
class NotificationService {
  private vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || 'BNxzG8VZ9pKdQw7fX2mYhL5bR3cJ1vN6tA4sD8kP9qW7eT2yU5iO3pL6mK8nH4jG2fV1xC9zB7aS5dQ3wE1rT4y';

  async requestPermission(): Promise<boolean> {
    try {
      if (!('Notification' in window)) {
        console.warn('This browser does not support notifications');
        return false;
      }

      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'denied') {
        console.warn('Notification permission denied');
        return false;
      }

      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      if (!messaging) {
        console.warn('Firebase Messaging not available');
        return null;
      }

      const currentToken = await getToken(messaging, { vapidKey: this.vapidKey });

      if (currentToken) {
        console.log('✅ FCM token obtained:', currentToken.substring(0, 20) + '...');
        return currentToken;
      } else {
        console.warn('No registration token available');
        return null;
      }
    } catch (error) {
      console.error('An error occurred while retrieving token:', error);
      return null;
    }
  }

  async saveToken(userId: string, token: string): Promise<void> {
    try {
      const tokensRef = collection(db, 'users', userId, 'fcm_tokens');

      const q = query(tokensRef, where('token', '==', token));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        await addDoc(tokensRef, {
          token,
          device: navigator.userAgent,
          created_at: serverTimestamp(),
          last_used: serverTimestamp(),
          active: true
        });
        console.log('✅ FCM token saved to Firestore');
      } else {
        const docRef = doc(db, 'users', userId, 'fcm_tokens', snapshot.docs[0].id);
        await updateDoc(docRef, {
          last_used: serverTimestamp(),
          active: true
        });
        console.log('✅ FCM token updated in Firestore');
      }
    } catch (error) {
      console.error('Error saving token:', error);
      throw error;
    }
  }

  setupForegroundListener(): void {
    if (!messaging) {
      console.warn('Firebase Messaging not available');
      return;
    }

    onMessage(messaging, (payload) => {
      console.log('📬 Foreground message received:', payload);

      const title = payload.notification?.title || 'Negentropy AI';
      const body = payload.notification?.body || 'Nueva notificación';

      toast(title, {
        description: body,
        action: payload.data?.route ? {
          label: 'Ver',
          onClick: () => {
            window.location.href = payload.data!.route!;
          }
        } : undefined,
        duration: 5000,
      });

      if (Notification.permission === 'granted') {
        new Notification(title, {
          body,
          icon: '/logo192.png',
          tag: payload.data?.tag || 'default',
          data: payload.data
        });
      }
    });
  }

  async sendTestNotification(): Promise<void> {
    try {
      if (Notification.permission === 'granted') {
        new Notification('🧪 Test Notification', {
          body: 'This is a test notification from Negentropy AI',
          icon: '/logo192.png',
          tag: 'test'
        });
        toast.success('Test notification sent!');
      } else {
        toast.error('Notification permission not granted');
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
      toast.error('Failed to send test notification');
    }
  }
}

export const notificationService = new NotificationService();
