"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateApiKey = void 0;
const admin = __importStar(require("firebase-admin"));
/**
 * Middleware to authenticate API requests using Bearer token
 * Validates the API key against the api_keys Firestore collection
 */
const authenticateApiKey = async (req, res, next) => {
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
    }
    catch (error) {
        console.error('Authentication error:', error);
        res.status(500).json({
            error: 'Internal Server Error',
            message: 'Authentication failed'
        });
        return;
    }
};
exports.authenticateApiKey = authenticateApiKey;
//# sourceMappingURL=auth.js.map