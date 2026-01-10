import { GoogleGenerativeAI } from '@google/generative-ai';

// ⭐ USA TU CUARTA API KEY
const API_KEY = "AIzaSyBXBv2ZSiSJyFhz8Bl6UCZAD7FXGjk-oMM";
const genAI = new GoogleGenerativeAI(API_KEY);

// ⭐ gemini-2.0-flash-exp (Probando si esta key tiene cuota)
const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash-exp'
});

export const callGemini = async (prompt: string) => {
    const result = await model.generateContent(prompt);
    return result.response.text();
};

/**
 * Llama a Gemini con contexto de negocio desde Firebase
 */
export async function callGeminiWithContext(
    prompt: string,
    businessContext: string
): Promise<string> {
    const fullPrompt = `${businessContext}\n\nPregunta del usuario: ${prompt}`;
    return callGemini(fullPrompt);
}
