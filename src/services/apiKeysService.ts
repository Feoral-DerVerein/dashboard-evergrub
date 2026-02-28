import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

export interface ApiKeyData {
    key: string;      // The "Secret Key"
    clientId: string; // The "Public ID"
    webhookSecret: string; // To verify signatures
    createdAt: string;
    lastUsed?: string;
    name: string;
    status: 'active' | 'revoked';

    // EPCIS External Integration
    epcisEndpoint?: string;
    epcisToken?: string;
}

const generateRandomString = (prefix: string, length: number) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}_${result}`;
};

export const apiKeysService = {
    getApiKey: async (userId: string): Promise<ApiKeyData | null> => {
        try {
            const docRef = doc(db, "api_keys", userId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                return docSnap.data() as ApiKeyData;
            }
            return null;
        } catch (error) {
            console.error("Error fetching API key:", error);
            return null;
        }
    },

    generateApiKey: async (userId: string, name: string = "Default Key"): Promise<ApiKeyData | null> => {
        try {
            const keyData: ApiKeyData = {
                clientId: generateRandomString('ne_cid', 20),
                key: generateRandomString('ne_sk', 32),
                webhookSecret: generateRandomString('whsec', 24),
                createdAt: new Date().toISOString(),
                name,
                status: 'active',
                epcisEndpoint: "",
                epcisToken: ""
            };

            await setDoc(doc(db, "api_keys", userId), keyData);
            return keyData;
        } catch (error) {
            console.error("Error generating API key:", error);
            return null;
        }
    },

    revokeApiKey: async (userId: string): Promise<boolean> => {
        try {
            await updateDoc(doc(db, "api_keys", userId), {
                status: 'revoked'
            });
            return true;
        } catch (error) {
            console.error("Error revoking API key:", error);
            return false;
        }
    },

    saveEpcisConfig: async (userId: string, endpoint: string, token: string): Promise<boolean> => {
        try {
            await updateDoc(doc(db, "api_keys", userId), {
                epcisEndpoint: endpoint,
                epcisToken: token
            });
            return true;
        } catch (error) {
            console.error("Error saving EPCIS config:", error);
            return false;
        }
    }
};
