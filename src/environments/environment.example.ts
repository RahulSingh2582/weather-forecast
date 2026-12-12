/**
 * Template for environment.ts, environment.qa.ts and environment.prod.ts.
 * Copy it under those names and add your WeatherAPI key (https://www.weatherapi.com).
 */
export const environment = {
  production: false,
  envName: 'development',

  // WeatherAPI.com
  weatherApiBaseUrl: 'https://api.weatherapi.com/v1',
  weatherApiKey: 'YOUR_WEATHER_API_KEY',

  features: {
    themeToggle: true,
  },
};
