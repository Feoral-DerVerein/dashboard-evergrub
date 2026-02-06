import { GoogleGenerativeAI } from "@google/generative-ai";

// PRODUCTION SECURITY: API Key MUST come from environment variable
// Never hardcode API keys in source code as they are exposed in the bundle
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
    console.error(`
════════════════════════════════════════════════════════════════
❌ CRITICAL: Gemini API Key Missing
════════════════════════════════════════════════════════════════
The VITE_GEMINI_API_KEY environment variable is not set.

To fix this:
1. Create a .env file in the project root
2. Add: VITE_GEMINI_API_KEY=your_actual_api_key_here
3. Restart the dev server

Note: Never commit API keys to version control!
════════════════════════════════════════════════════════════════
    `);
}

// Initialize Gemini (will fail gracefully if no key)
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

/**
 * Calls Google Gemini (Flash or Pro) with a system prompt and user message.
 * Maintains the same signature as the previous OpenAI integration for easy swapping.
 */
export async function callGemini(
    prompt: string,
    systemContext: string
): Promise<string> {
    if (!apiKey || !genAI) {
        console.error("❌ Google Gemini API Key is missing. Please set VITE_GEMINI_API_KEY in .env");
        return "Error: No tengo configurada mi clave de API de Gemini. Por favor configúrala.";
    }

    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: {
                temperature: 0.8,  // Increased for more creative/natural responses
                maxOutputTokens: 3000  // Increased for rich, detailed responses
            }
        });

        // Gemini Pro doesn't support systemInstruction, so prepend it to the prompt
        const fullPrompt = `${systemContext}\n\nUser: ${prompt}`;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = response.text();

        return text || "No pude generar una respuesta.";

    } catch (error: any) {
        console.error('Error calling Gemini:', error);

        // Handle specific errors like 403 (Invalid Key)
        if (error.message?.includes('403') || error.message?.includes('API key')) {
            return "Error de autenticación con Google Gemini. Verifica tu API Key.";
        }

        throw new Error(error.message || 'No se pudo conectar con Google Gemini');
    }
}
