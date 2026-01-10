import OpenAI from 'openai';

const apiKey = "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";

const openai = new OpenAI({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true // Necesario para client-side
});

/**
 * Llama a OpenAI y devuelve la respuesta como texto
 */
export async function callOpenAI(
    prompt: string,
    systemContext: string
): Promise<string> {
    try {
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: systemContext },
                { role: "user", content: prompt }
            ],
            model: "gpt-4o-mini", // Modelo rápido, inteligente y económico
            temperature: 0.7,
        });

        return completion.choices[0]?.message?.content || "No pude generar una respuesta.";

    } catch (error: any) {
        console.error('Error en callOpenAI:', error);
        throw new Error(error.message || 'No se pudo conectar con OpenAI');
    }
}
