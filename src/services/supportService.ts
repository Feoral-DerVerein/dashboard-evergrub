
import emailjs from '@emailjs/browser';

// EmailJS Configuration
// In a production app, these should be environment variables (VITE_EMAILJS_SERVICE_ID, etc.)
// For this setup, we'll keep them here as requested.
const SERVICE_ID = 'service_e0kz9rf';
const TEMPLATE_ID = 'template_1jk270s';
const PUBLIC_KEY = 'ZoBeXwVW0hqBwHzia';

interface SupportMessageData {
    name: string;
    email: string;
    subject: string;
    message: string;
}

export const supportService = {
    /**
     * Send a support message using EmailJS
     */
    sendMessage: async (data: SupportMessageData): Promise<void> => {
        try {
            await emailjs.send(
                SERVICE_ID,
                TEMPLATE_ID,
                {
                    name: data.name,
                    email: data.email,
                    subject: data.subject,
                    message: data.message,
                },
                PUBLIC_KEY
            );
        } catch (error: any) {
            console.error('EmailJS Error:', error);
            // Propagate the actual error text if available (EmailJS usually sends 'text')
            throw new Error(error.text || error.message || 'Failed to send email');
        }
    }
};
