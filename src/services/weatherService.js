import axios from 'axios';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export const weatherService = {
  async getWeather(city) {
    if (!config.openweatherApiKey || config.openweatherApiKey === '...') {
      return "⚠️ Clé API OpenWeatherMap non configurée. Ajoute `OPENWEATHER_API_KEY` dans le fichier `.env` !";
    }

    try {
      const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
        params: {
          q: city,
          appid: config.openweatherApiKey,
          units: 'metric',
          lang: 'fr',
        },
        timeout: 10000,
      });

      const { name, main, weather, wind, sys } = response.data;
      const icon = this.getWeatherEmoji(weather[0].id);

      return `🌤 *Météo pour ${name}, ${sys.country}* ${icon}
━━━━━━━━━━━━━━━━━━━━
🌡 *Température* : ${main.temp}°C (ressenti ${main.feels_like}°C)
☁️ *Condition* : ${weather[0].description}
💧 *Humidité* : ${main.humidity}%
💨 *Vent* : ${wind.speed} km/h
📊 *Pression* : ${main.pressure} hPa`;
    } catch (error) {
      logger.error('Weather Error:', { error: error?.response?.data || error?.message });
      if (error?.response?.status === 404) {
        return `❌ Ville "${city}" introuvable. Essaie un nom plus précis (ex: "Paris,FR").`;
      }
      return `❌ Erreur météo : ${error?.response?.data?.message || error.message}`;
    }
  },

  getWeatherEmoji(id) {
    if (id >= 200 && id < 300) return '⛈️'; // Thunderstorm
    if (id >= 300 && id < 400) return '🌧️'; // Drizzle
    if (id >= 500 && id < 600) return '🌧️'; // Rain
    if (id >= 600 && id < 700) return '❄️'; // Snow
    if (id >= 700 && id < 800) return '🌫️'; // Atmosphere
    if (id === 800) return '☀️'; // Clear
    if (id > 800) return '☁️'; // Clouds
    return '🌤️';
  },
};