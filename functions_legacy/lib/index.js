"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatWithGemini = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// MINIMAL INDEX.TS FOR DIAGNOSIS
// We are isolating the crash by removing all other exports.
try {
    admin.initializeApp();
    console.log("✅ Admin Initialized in Global Scope");
}
catch (e) {
    console.error("💥 Admin Initialization Failed:", e);
}
// --------------------------------------------------------
// 1. CHAT (Sanity Check Version)
// --------------------------------------------------------
exports.chatWithGemini = functions.https.onCall(async (data, context) => {
    console.log("📍 chatWithGemini ISOLATION CHECK called");
    return {
        text: "✅ ISOLATION CHECK PASSED: The function is alive. The crash was caused by another module."
    };
});
//# sourceMappingURL=index.js.map