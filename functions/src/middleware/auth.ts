import * as admin from 'firebase-admin';
import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedRequest extends Request {
    userId?: string;
    apiKey?: string;
}

/**
 * Middleware to authenticate API requests using Bearer token
 * Validates the API key against the api_keys Firestore collection
 */
export const authenticateApiKey = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Extract Bearer token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({
                error: 'Unauthorized',
                message: 'Missing or invalid Authorization header. Use: Authorization: Bearer YOUR_API_KEY'
            });
            return;
        }

        const apiKey = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Query Firestore for this API key
        const apiKeysRef = admin.firestore().collection('api_keys');
        const snapshot = await apiKeysRef.where('key', '==', apiKey).limit(1).get();

        if (snapshot.empty) {
            res.status(401).json({
                error: 'Unauthorized',
                message: 'Invalid API key'
            });
            return;
        }

        const keyDoc = snapshot.docs[0];
        const keyData = keyDoc.data();

        // Check if key is active
        if (keyData.status !== 'active') {
            res.status(401).json({
                error: 'Unauthorized',
                message: 'API key has been revoked'
            });
            return;
        }

        // Update last_used timestamp (optional, can be async)
        keyDoc.ref.update({
            lastUsed: admin.firestore.FieldValue.serverTimestamp()
        }).catch(err => console.error('Error updating lastUsed:', err));

        // Attach userId to request for downstream handlers
        req.userId = keyDoc.id; // The document ID is the userId
        req.apiKey = apiKey;

        next();
    } catch (error) {
        console.error('Authentication error:', error);
        res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication failed'
        });
        return;
    }
};
