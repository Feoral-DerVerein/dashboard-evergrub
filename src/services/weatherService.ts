
export interface WeatherData {
    temperature: number;
    weatherCode: number;
    windSpeed: number;
    isDay: boolean; // 1 = day, 0 = night
    time: string;
}

export interface WeatherImpact {
    condition: string;
    impact: "Positive" | "Negative" | "Neutral";
    impactCode: "positive" | "negative" | "neutral";
    description: string;
}

export const weatherService = {
    /**
     * Fetches current weather from Open-Meteo API.
     * Default location: Barcelona (41.3851, 2.1734)
     * Note: Open-Meteo is free and does NOT require an API Key.
     */
    async getCurrentWeather(lat: number = 41.3851, lon: number = 2.1734): Promise<WeatherData | null> {
        try {
            const response = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
            );

            if (!response.ok) throw new Error('Weather API failed');

            const data = await response.json();
            const current = data.current_weather;

            return {
                temperature: current.temperature,
                weatherCode: current.weathercode,
                windSpeed: current.windspeed,
                isDay: current.is_day === 1,
                time: current.time
            };
        } catch (error) {
            console.error("Error fetching weather:", error);
            return null;
        }
    },

    /**
     * Translates WMO weather code into business impact
     */
    analyzeImpact(weatherCode: number): WeatherImpact {
        // WMO Weather interpretation codes (WW)
        // 0: Clear sky
        // 1, 2, 3: Mainly clear, partly cloudy, and overcast
        // 45, 48: Fog
        // 51, 53, 55: Drizzle
        // 61, 63, 65: Rain
        // 71, 73, 75: Snow
        // 80, 81, 82: Rain showers
        // 95, 96, 99: Thunderstorm

        if (weatherCode === 0 || weatherCode === 1) {
            return {
                condition: "Cielo Despejado",
                impact: "Positive",
                impactCode: "positive",
                description: "Buen clima, tráfico peatonal estable."
            };
        }

        if (weatherCode >= 51 && weatherCode <= 67 || weatherCode >= 80 && weatherCode <= 82) {
            return {
                condition: "Lluvioso",
                impact: "Negative",
                impactCode: "negative",
                description: "Posible reducción de clientes por lluvia."
            };
        }

        if (weatherCode >= 71 && weatherCode <= 77 || weatherCode >= 85 && weatherCode <= 86) {
            return {
                condition: "Nieve",
                impact: "Negative",
                impactCode: "negative",
                description: "Tráfico afectado por nieve."
            };
        }

        if (weatherCode >= 95) {
            return {
                condition: "Tormenta",
                impact: "Negative",
                impactCode: "negative",
                description: "Alerta de tormenta, baja afluencia."
            };
        }

        // Default neutral (Cloudy, Fog, etc.)
        return {
            condition: "Nublado / Estable",
            impact: "Neutral",
            impactCode: "neutral",
            description: "Condiciones climáticas sin impacto significativo."
        };
    }
};
