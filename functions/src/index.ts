import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

export const chatWithGemini = functions.https.onCall(async (data, context) => {
    return { text: "✅ REBUILD SUCCESS: Backend is responding from the fresh environment." };
});
