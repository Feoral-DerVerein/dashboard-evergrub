import { useState, useEffect } from "react";
import { Cloud, Sun, CloudRain, CloudSnow, MapPin } from "lucide-react";
import { weatherService } from "@/services/weatherService";
import { storeProfileService } from "@/services/storeProfileService";
import { useAuth } from "@/context/AuthContext";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

// Extended interface for UI display
interface LocalWeatherData {
    temperature: number;
    weatherCode: number;
    windSpeed: number;
    isDay: boolean;
    time: string;
    condition: string;
    humidity: number;
    feelsLike: number;
    description: string;
    forecast: any[];
}

const WeatherHeaderWidget = () => {
    const { user } = useAuth();
    const [weather, setWeather] = useState<LocalWeatherData | null>(null);
    const [loading, setLoading] = useState(true);
    const [locationName, setLocationName] = useState("Local");

    useEffect(() => {
        const fetchWeather = async () => {
            try {
                setLoading(true);
                let lat = 41.3851; // Barcelona
                let lon = 2.1734;
                let name = "Barcelona";

                if (user) {
                    const profile = await storeProfileService.getStoreProfile(user.uid);
                    if (profile) {
                        name = profile.name || "Barcelona";
                        if (profile.latitude && profile.longitude) {
                            lat = profile.latitude;
                            lon = profile.longitude;
                        }
                    }
                }

                setLocationName(name);
                const data = await weatherService.getCurrentWeather(lat, lon);

                if (data) {
                    const impact = weatherService.analyzeImpact(data.weatherCode);

                    // Map WMO code to simple condition string for UI
                    const getConditionName = (code: number): string => {
                        if (code <= 1) return 'clear';
                        if (code <= 48) return 'clouds';
                        if (code <= 67 || (code >= 80 && code <= 82)) return 'rain';
                        if (code <= 77 || (code >= 85 && code <= 86)) return 'snow';
                        return 'clouds';
                    };

                    setWeather({
                        temperature: Math.round(data.temperature),
                        weatherCode: data.weatherCode,
                        windSpeed: Math.round(data.windSpeed),
                        isDay: data.isDay,
                        time: data.time,
                        condition: getConditionName(data.weatherCode),
                        humidity: 65,
                        feelsLike: Math.round(data.temperature),
                        description: impact.condition,
                        forecast: []
                    });
                } else {
                    throw new Error('Fallback needed');
                }
            } catch (error) {
                console.error('Weather data unavailable:', error);
                setWeather({
                    temperature: 15,
                    weatherCode: 0,
                    windSpeed: 10,
                    isDay: true,
                    time: new Date().toISOString(),
                    condition: "clear",
                    humidity: 45,
                    feelsLike: 16,
                    description: "Barcelona (Demo)",
                    forecast: []
                });
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
        const interval = setInterval(fetchWeather, 600000);
        return () => clearInterval(interval);
    }, [user]);

    const getWeatherIcon = (condition: string) => {
        const iconClass = "w-4 h-4";
        switch (condition?.toLowerCase()) {
            case 'clear':
                return <Sun className={`${iconClass} text-yellow-500`} />;
            case 'clouds':
                return <Cloud className={`${iconClass} text-gray-400`} />;
            case 'rain':
                return <CloudRain className={`${iconClass} text-blue-400`} />;
            case 'snow':
                return <CloudSnow className={`${iconClass} text-blue-200`} />;
            default:
                return <Cloud className={`${iconClass} text-gray-400`} />;
        }
    };

    if (loading && !weather) {
        return (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 animate-pulse">
                <div className="w-4 h-4 bg-gray-200 rounded"></div>
                <div className="w-8 h-4 bg-gray-200 rounded"></div>
            </div>
        );
    }

    if (!weather) return null;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-50 to-sky-50 border border-blue-100/50 hover:border-blue-200 transition-all group">
                    {getWeatherIcon(weather.condition)}
                    <span className="text-sm font-medium text-blue-900">{weather.temperature}°</span>
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-4" align="end">
                <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-center gap-2">
                        {getWeatherIcon(weather.condition)}
                        <div>
                            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {locationName}
                            </p>
                        </div>
                    </div>

                    {/* Temperature */}
                    <div>
                        <span className="text-3xl font-bold text-foreground">{weather.temperature}°C</span>
                        <p className="text-sm text-muted-foreground capitalize">{weather.description}</p>
                        <p className="text-xs text-muted-foreground">Feels like {weather.feelsLike}°C</p>
                    </div>

                    {/* Additional Info */}
                    <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>💧 {weather.humidity}%</span>
                        <span>💨 {weather.windSpeed} km/h</span>
                    </div>

                    {/* AI Tip */}
                    <div className="bg-amber-50 rounded-md p-2 border border-amber-100">
                        <p className="text-xs text-amber-800">
                            💡 {weather.temperature < 15 ? "Higher demand for hot drinks likely." : "Iced beverage promos recommended."}
                        </p>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default WeatherHeaderWidget;
