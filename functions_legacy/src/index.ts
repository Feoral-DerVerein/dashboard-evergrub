import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

// MINIMAL INDEX.TS FOR DIAGNOSIS
// We are isolating the crash by removing all other exports.

try {
    admin.initializeApp();
    console.log("✅ Admin Initialized in Global Scope");
} catch (e) {
    console.error("💥 Admin Initialization Failed:", e);
}

// --------------------------------------------------------
// 1. CHAT (Sanity Check Version)
// --------------------------------------------------------
export const chatWithGemini = functions.https.onCall(async (data, context) => {
    console.log("📍 chatWithGemini ISOLATION CHECK called");
    return {
        text: "✅ ISOLATION CHECK PASSED: The function is alive. The crash was caused by another module."
    };
});
