# 🔑 Cómo obtener tu API Key de Google Gemini

Para "despertar" a Aladdin con el cerebro de Google Gemini, necesitamos una llave digital.

## Paso 1: Ir a Google AI Studio
1. Entra a [Google AI Studio](https://aistudio.google.com/).
2. Inicia sesión con tu cuenta de Google (preferiblemente la misma del proyecto).

## Paso 2: Crear la Key
1. En el menú de la izquierda, haz clic en **"Get API key"**.
2. Haz clic en el botón azul **"Create API key"**.
3. Selecciona tu proyecto de Google Cloud (si te deja elegir) o "Create API key in new project".
4. Copia la cadena de caracteres que empieza por `AIza...`.

## Paso 3: Dámela (o configurala)
Una vez la tengas, pégala aquí en el chat, o si prefieres seguridad máxima, ejecútalo así en tu terminal:

```bash
# En tu archivo .env.local (yo lo crearé por ti si me das la clave)
VITE_GEMINI_API_KEY="AIzaSy..."
```

**¿Por qué Gemini?**
- Es multimodal (entiende imágenes y texto).
- Es mucho más rápido y barato para el volumen de datos que manejamos en Negentropy.
- Se integra nativamente con el resto de tu stack de Google.
