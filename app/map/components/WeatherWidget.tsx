'use client';

import { useState, useEffect } from 'react';

interface WeatherData {
    temp: number;
    condition: string;
    icon: string;
    humidity: number;
    wind: number;
    description: string;
}

interface WeatherWidgetProps {
    lat: number;
    lng: number;
    onWeatherChange?: (weather: WeatherData | null) => void;
}

// Weather condition mappings for routing recommendations
const weatherRecommendations: Record<string, { message: string; preferShade: boolean; preferCovered: boolean }> = {
    'clear': { message: 'Great day for walking!', preferShade: true, preferCovered: false },
    'clouds': { message: 'Comfortable weather', preferShade: false, preferCovered: false },
    'rain': { message: 'Consider covered paths', preferShade: false, preferCovered: true },
    'drizzle': { message: 'Light rain - covered paths recommended', preferShade: false, preferCovered: true },
    'thunderstorm': { message: 'Seek shelter if possible', preferShade: false, preferCovered: true },
    'snow': { message: 'Watch for slippery paths', preferShade: false, preferCovered: true },
    'mist': { message: 'Low visibility - take care', preferShade: false, preferCovered: false },
    'fog': { message: 'Low visibility - take care', preferShade: false, preferCovered: false },
};

const weatherIcons: Record<string, string> = {
    'clear': '☀️',
    'clouds': '☁️',
    'rain': '🌧️',
    'drizzle': '🌦️',
    'thunderstorm': '⛈️',
    'snow': '❄️',
    'mist': '🌫️',
    'fog': '🌫️',
    'default': '🌡️',
};

export default function WeatherWidget({ lat, lng, onWeatherChange }: WeatherWidgetProps) {
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        async function fetchWeather() {
            // Only fetch if we have valid coordinates
            if (!lat || !lng) return;

            setLoading(true);
            setError(null);

            try {
                // Using Open-Meteo API (free, no API key required)
                const response = await fetch(
                    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`
                );

                if (!response.ok) throw new Error('Failed to fetch weather');

                const data = await response.json();
                const current = data.current;

                // Map weather codes to conditions
                const weatherCode = current.weather_code;
                let condition = 'clear';
                let description = 'Clear sky';

                if (weatherCode >= 0 && weatherCode <= 3) {
                    condition = weatherCode === 0 ? 'clear' : 'clouds';
                    description = weatherCode === 0 ? 'Clear sky' : 'Partly cloudy';
                } else if (weatherCode >= 45 && weatherCode <= 48) {
                    condition = 'fog';
                    description = 'Foggy';
                } else if (weatherCode >= 51 && weatherCode <= 57) {
                    condition = 'drizzle';
                    description = 'Drizzle';
                } else if (weatherCode >= 61 && weatherCode <= 67) {
                    condition = 'rain';
                    description = 'Rainy';
                } else if (weatherCode >= 71 && weatherCode <= 77) {
                    condition = 'snow';
                    description = 'Snowy';
                } else if (weatherCode >= 80 && weatherCode <= 82) {
                    condition = 'rain';
                    description = 'Rain showers';
                } else if (weatherCode >= 95 && weatherCode <= 99) {
                    condition = 'thunderstorm';
                    description = 'Thunderstorm';
                }

                const weatherData: WeatherData = {
                    temp: Math.round(current.temperature_2m),
                    condition,
                    icon: weatherIcons[condition] || weatherIcons.default,
                    humidity: current.relative_humidity_2m,
                    wind: Math.round(current.wind_speed_10m),
                    description,
                };

                setWeather(weatherData);
                onWeatherChange?.(weatherData);
            } catch (err) {
                setError('Unable to load weather');
                onWeatherChange?.(null);
            } finally {
                setLoading(false);
            }
        }

        fetchWeather();
        // Refresh weather every 10 minutes
        const interval = setInterval(fetchWeather, 600000);
        return () => clearInterval(interval);
    }, [lat, lng, onWeatherChange]);

    if (loading) {
        return (
            <div className="glass-panel px-3 py-2 flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[var(--color-border)] animate-pulse" />
                <div className="w-12 h-4 rounded bg-[var(--color-border)] animate-pulse" />
            </div>
        );
    }

    if (error || !weather) {
        return null;
    }

    const recommendation = weatherRecommendations[weather.condition] || weatherRecommendations.clear;

    return (
        <div className="relative">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="glass-panel px-3 py-2 flex items-center gap-2 hover:bg-[var(--color-surface)] transition-all cursor-pointer"
                aria-expanded={isExpanded}
            >
                <span className="text-lg">{weather.icon}</span>
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{weather.temp}°C</span>
                <svg className={`w-3 h-3 text-[var(--color-text-tertiary)] transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isExpanded && (
                <div className="absolute top-full right-0 mt-2 glass-panel p-4 min-w-[220px] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center gap-3 mb-3">
                        <span className="text-3xl">{weather.icon}</span>
                        <div>
                            <p className="text-xl font-semibold text-[var(--color-text-primary)]">{weather.temp}°C</p>
                            <p className="text-sm text-[var(--color-text-secondary)]">{weather.description}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
                            <span>💧</span>
                            <span>{weather.humidity}%</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
                            <span>💨</span>
                            <span>{weather.wind} km/h</span>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--color-border)]">
                        <p className="text-xs font-medium text-[var(--color-accent)]">
                            💡 {recommendation.message}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

export type { WeatherData };
