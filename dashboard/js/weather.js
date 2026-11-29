// Live weather from Open-Meteo (free, no API key): https://open-meteo.com
const Weather = (() => {
  const CODES = {
    0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Rain showers', 81: 'Rain showers',
    82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm w/ hail', 99: 'Thunderstorm w/ hail',
  };

  async function get() {
    const { lat, lon } = CONFIG.LOCATION;
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lat}&longitude=${lon}`
      + '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m'
      + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      + '&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch'
      + '&timezone=auto&forecast_days=2';

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather API returned ${res.status}`);
    const d = await res.json();

    return {
      temp: Math.round(d.current.temperature_2m),
      humidity: d.current.relative_humidity_2m,
      wind: Math.round(d.current.wind_speed_10m),
      condition: CODES[d.current.weather_code] || 'Unknown',
      high: Math.round(d.daily.temperature_2m_max[0]),
      low: Math.round(d.daily.temperature_2m_min[0]),
      rainChanceToday: d.daily.precipitation_probability_max[0],
      rainChanceTomorrow: d.daily.precipitation_probability_max[1],
      lowTomorrow: Math.round(d.daily.temperature_2m_min[1]),
    };
  }

  return { get };
})();
