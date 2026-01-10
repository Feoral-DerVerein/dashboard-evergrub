"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatWithGemini = void 0;
const functions = require("firebase-functions");
// SANITY CHECK: Pure function, no external dependencies, no logic.
exports.chatWithGemini = functions.https.onCall(async (data, context) => {
    console.log("📍 chatWithGemini SANITY CHECK called");
    return { text: "✅ SANITY CHECK PASSED: The function is reachable and responding." };
});
//# sourceMappingURL=chat.js.map