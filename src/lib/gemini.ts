import { GoogleGenerativeAI } from "@google/generative-ai";

// PRODUCTION SECURITY: API Key MUST come from environment variable
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
    console.warn("⚠️ VITE_GEMINI_API_KEY no está configurada en .env");
}

// Initialize Gemini (will fail gracefully if no key)
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Models to try in order of preference (fallback chain)
const MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"];

/**
 * Calls Google Gemini with automatic model fallback.
 * Tries gemini-1.5-flash → gemini-1.5-pro → gemini-pro.
 */
export async function callGemini(
    prompt: string,
    systemContext: string,
    modelOverride?: string
): Promise<string> {
    if (!apiKey || !genAI) {
        return "⚠️ El asistente IA no tiene API Key configurada. Añade VITE_GEMINI_API_KEY en el archivo .env y reinicia el servidor.";
    }

    const modelsToTry = modelOverride ? [modelOverride] : MODELS;

    for (const modelName of modelsToTry) {
        try {
            console.log(`🤖 Trying model: ${modelName}`);

            const model = genAI.getGenerativeModel({
                model: modelName,
                generationConfig: {
                    temperature: 0.8,
                    maxOutputTokens: 3000,
                }
            });

            const fullPrompt = `${systemContext}\n\nUser: ${prompt}`;
            const result = await model.generateContent(fullPrompt);
            const response = await result.response;
            const text = response.text();

            console.log(`✅ Success with model: ${modelName}`);
            return text || "No pude generar una respuesta.";

        } catch (error: any) {
            const msg = error?.message || "";
            const isAuthError =
                msg.includes("API key expired") ||
                msg.includes("API_KEY_INVALID") ||
                msg.includes("403") ||
                msg.includes("401") ||
                msg.includes("API key");

            if (isAuthError) {
                console.error(`❌ Auth error with model ${modelName}:`, msg);
                // Auth errors won't improve with a different model — stop retrying
                return "⚠️ La API Key de Gemini ha expirado o no es válida. Ve a **Google AI Studio** (aistudio.google.com) → *Get API Key* → copia la nueva key y actualiza VITE_GEMINI_API_KEY en el archivo .env del proyecto.";
            }

            const isModelUnavailable =
                msg.includes("404") ||
                msg.includes("not found") ||
                msg.includes("not supported");

            if (isModelUnavailable) {
                console.warn(`⚠️ Model ${modelName} unavailable, trying next...`);
                continue; // Try the next model
            }

            // For other errors, log and try next model
            console.error(`Error with model ${modelName}:`, msg);
            if (modelName === modelsToTry[modelsToTry.length - 1]) {
                // Last model also failed
                throw error;
            }
            continue;
        }
    }

    return "No se pudo conectar con ningún modelo de Gemini. Verifica tu API Key.";
}
