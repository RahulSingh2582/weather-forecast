/** WeatherAPI.com forecast.json response (aqi=yes, alerts=yes) */

export interface IWeatherResponse {
  location: Location;
  current: Current;
  forecast: Forecast;
  alerts?: { alert: IAlert[] };
}

// Current
export interface Current {
  last_updated: string;
  last_updated_epoch: number;
  temp_c: number;
  temp_f: number;
  is_day: number;
  condition: ICondition;
  wind_mph: number;
  wind_kph: number;
  wind_degree: number;
  wind_dir: string;
  pressure_mb: number;
  pressure_in: number;
  precip_mm: number;
  precip_in: number;
  humidity: number;
  cloud: number;
  feelslike_c: number;
  feelslike_f: number;
  windchill_c: number;
  windchill_f: number;
  heatindex_c: number;
  heatindex_f: number;
  dewpoint_c: number;
  dewpoint_f: number;
  vis_km: number;
  vis_miles: number;
  uv: number;
  gust_mph: number;
  gust_kph: number;
  air_quality?: IAirQuality;
}

export interface IAirQuality {
  co: number;
  no2: number;
  o3: number;
  so2: number;
  pm2_5: number;
  pm10: number;
  'us-epa-index': number;
  'gb-defra-index': number;
}

// Location
export interface Location {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  tz_id: string;
  localtime_epoch: number;
  localtime: string; // "2026-12-12 14:23"
}

// Forecast
export interface Forecast {
  forecastday: IforecastDay[];
}

export interface IforecastDay {
  date: string; // "2026-12-12"
  date_epoch: number;
  day: Day;
  astro: Astro;
  hour: Hour[];
}

export interface Day {
  maxtemp_c: number;
  maxtemp_f: number;
  mintemp_c: number;
  mintemp_f: number;
  avgtemp_c: number;
  avgtemp_f: number;
  maxwind_kph: number;
  maxwind_mph: number;
  totalprecip_mm: number;
  totalprecip_in: number;
  totalsnow_cm: number;
  avghumidity: number;
  avgvis_km: number;
  avgvis_miles: number;
  daily_will_it_rain: number;
  daily_chance_of_rain: number;
  daily_will_it_snow: number;
  daily_chance_of_snow: number;
  uv: number;
  condition: ICondition;
}

export interface Astro {
  sunrise: string; // "07:43 AM"
  sunset: string;
  moonrise: string;
  moonset: string;
  moon_phase: string;
  moon_illumination: number;
  is_moon_up: number;
  is_sun_up: number;
}

export interface Hour {
  time_epoch: number;
  time: string; // "2026-12-12 14:00"
  temp_c: number;
  temp_f: number;
  is_day: number;
  condition: ICondition;
  wind_kph: number;
  wind_mph: number;
  wind_degree: number;
  wind_dir: string;
  humidity: number;
  cloud: number;
  feelslike_c: number;
  feelslike_f: number;
  chance_of_rain: number;
  chance_of_snow: number;
  will_it_rain: number;
  will_it_snow: number;
  uv: number;
}

export interface ICondition {
  text: string;
  code: number;
  icon: string;
}

export interface IAlert {
  headline: string;
  severity: string;
  event: string;
  areas: string;
  effective: string;
  expires: string;
  desc: string;
  instruction: string;
}

// Search autocomplete
export interface ISearchLocation {
  id: number;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  url: string;
}
