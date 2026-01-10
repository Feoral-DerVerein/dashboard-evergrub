import * as functions from "firebase-functions";

// SANITY CHECK: Pure function, no external dependencies, no logic.
export const chatWithGemini = functions.https.onCall(async (data, context) => {
    console.log("📍 chatWithGemini SANITY CHECK called");
    return { text: "✅ SANITY CHECK PASSED: The function is reachable and responding." };
});
