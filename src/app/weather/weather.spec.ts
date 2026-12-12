import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { Mock } from 'vitest';

import { Weather } from './weather';
import { WeatherService } from '../weather-service';
import { Hour, ISearchLocation, IWeatherResponse } from './weather.modal';

// 2026-12-12 00:00 UTC
const DAY_START = 1797033600;
const HOUR = 3600;

function makeHour(epoch: number): Hour {
  return {
    time_epoch: epoch,
    time: new Date(epoch * 1000).toISOString().slice(0, 16).replace('T', ' '),
    temp_c: 20,
    temp_f: 68,
    is_day: 1,
    condition: { text: 'Sunny', code: 1000, icon: '//cdn.weatherapi.com/weather/64x64/day/113.png' },
    wind_kph: 10,
    wind_mph: 6,
    wind_degree: 90,
    wind_dir: 'E',
    humidity: 50,
    cloud: 0,
    feelslike_c: 20,
    feelslike_f: 68,
    chance_of_rain: 0,
    chance_of_snow: 0,
    will_it_rain: 0,
    will_it_snow: 0,
    uv: 3,
  };
}

function makeDay(start: number) {
  const hours: Hour[] = [];
  for (let i = 0; i < 24; i++) {
    hours.push(makeHour(start + i * HOUR));
  }
  return {
    date: new Date(start * 1000).toISOString().slice(0, 10),
    date_epoch: start,
    day: {
      maxtemp_c: 25, maxtemp_f: 77, mintemp_c: 12, mintemp_f: 53.6, avgtemp_c: 18, avgtemp_f: 64.4,
      maxwind_kph: 14, maxwind_mph: 8.7, totalprecip_mm: 0, totalprecip_in: 0, totalsnow_cm: 0,
      avghumidity: 45, avgvis_km: 10, avgvis_miles: 6, daily_will_it_rain: 0, daily_chance_of_rain: 0,
      daily_will_it_snow: 0, daily_chance_of_snow: 0, uv: 4,
      condition: { text: 'Sunny', code: 1000, icon: '//cdn.weatherapi.com/weather/64x64/day/113.png' },
    },
    astro: {
      sunrise: '07:00 AM', sunset: '05:30 PM', moonrise: '01:10 AM', moonset: '01:20 PM',
      moon_phase: 'Waning Crescent', moon_illumination: 30, is_moon_up: 0, is_sun_up: 1,
    },
    hour: hours,
  };
}

/** Builds a forecast with 2 full days. `localHour` sets the current local time. */
function mockWeather(localHour = 14, condition = 'Sunny', isDay = 1): IWeatherResponse {
  return {
    location: {
      name: 'New Delhi',
      region: 'Delhi',
      country: 'India',
      lat: 28.6,
      lon: 77.2,
      tz_id: 'Asia/Kolkata',
      localtime_epoch: DAY_START + localHour * HOUR + 23 * 60,
      localtime: '2026-12-12 14:23',
    },
    current: {
      last_updated: '2026-12-12 14:15',
      last_updated_epoch: DAY_START + localHour * HOUR,
      temp_c: 20.6,
      temp_f: 69.1,
      is_day: isDay,
      condition: { text: condition, code: 1000, icon: '//cdn.weatherapi.com/weather/64x64/day/113.png' },
      wind_mph: 6.9, wind_kph: 11.2, wind_degree: 300, wind_dir: 'WNW',
      pressure_mb: 1015, pressure_in: 29.97, precip_mm: 0, precip_in: 0,
      humidity: 40, cloud: 0, feelslike_c: 20, feelslike_f: 68,
      windchill_c: 20, windchill_f: 68, heatindex_c: 20, heatindex_f: 68,
      dewpoint_c: 7, dewpoint_f: 44.6, vis_km: 4, vis_miles: 2,
      uv: 3, gust_mph: 9, gust_kph: 14.5,
      air_quality: {
        co: 900, no2: 40, o3: 60, so2: 10, pm2_5: 120.5, pm10: 180.2,
        'us-epa-index': 4, 'gb-defra-index': 10,
      },
    },
    forecast: {
      forecastday: [makeDay(DAY_START), makeDay(DAY_START + 24 * HOUR)],
    },
  };
}

const PLACES: ISearchLocation[] = [
  { id: 1125257, name: 'New Delhi', region: 'Delhi', country: 'India', lat: 28.6, lon: 77.2, url: 'new-delhi' },
  { id: 999, name: 'Delhi', region: 'Ontario', country: 'Canada', lat: 42.8, lon: -80.5, url: 'delhi-ontario' },
];

describe('Weather', () => {
  let component: Weather;
  let fixture: ComponentFixture<Weather>;
  let service: { getweather: Mock; searchLocations: Mock };
  let getCurrentPosition: Mock;

  function setGeolocation(value: unknown) {
    Object.defineProperty(navigator, 'geolocation', { value, configurable: true });
  }

  function position(lat: number, lon: number, accuracy: number): GeolocationPosition {
    return { coords: { latitude: lat, longitude: lon, accuracy } } as GeolocationPosition;
  }

  function positionError(code: number): GeolocationPositionError {
    return { code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError;
  }

  beforeEach(async () => {
    localStorage.clear();
    getCurrentPosition = vi.fn();
    setGeolocation({ getCurrentPosition });

    service = {
      getweather: vi.fn(() => of(mockWeather())),
      searchLocations: vi.fn(() => of(PLACES)),
    };

    await TestBed.configureTestingModule({
      imports: [Weather],
      providers: [{ provide: WeatherService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(Weather);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    component.ngOnDestroy();
    vi.useRealTimers();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  /* ---------------- Location ---------------- */

  describe('location', () => {
    it('asks the browser for a high accuracy position on start', () => {
      component.ngOnInit();

      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
      const options = getCurrentPosition.mock.calls[0][2];
      expect(options.enableHighAccuracy).toBe(true);
      expect(component.loading).toBe(true);
      expect(component.waitingForGps).toBe(true);
    });

    it('loads weather for the gps coordinates', () => {
      component.getMyLocation();
      component.onLocationFound(position(28.67, 77.29, 131));

      expect(service.getweather).toHaveBeenCalledWith({ lat: 28.67, lon: 77.29 });
      expect(component.isMyLocation).toBe(true);
      expect(component.isApproxLocation).toBe(false);
      expect(component.waitingForGps).toBe(false);
    });

    it('shows accuracy in metres below 1 km', () => {
      component.getMyLocation();
      component.onLocationFound(position(28.6, 77.2, 25.4));

      expect(component.accuracyText).toBe('25 m');
      expect(component.accuracyKm).toBeCloseTo(0.025);
    });

    it('shows accuracy in km from 1 km', () => {
      component.getMyLocation();
      component.onLocationFound(position(28.6, 77.2, 12345));

      expect(component.accuracyText).toBe('12 km');
      expect(component.accuracyKm).toBeCloseTo(12.345);
    });

    it('ignores a gps result that arrives after a city was searched', () => {
      component.getMyLocation();
      component.selectCity(PLACES[0]);
      service.getweather.mockClear();

      component.onLocationFound(position(30.9, 75.8, 50));

      expect(service.getweather).not.toHaveBeenCalled();
      expect(component.isMyLocation).toBe(false);
    });

    it('falls back to ip location when permission is denied', () => {
      component.getMyLocation();
      component.onLocationError(positionError(1));

      expect(service.getweather).toHaveBeenCalledWith({ city: 'auto:ip' });
      expect(component.isApproxLocation).toBe(true);
      expect(component.approxReason).toBe('Location permission is blocked.');
    });

    it('falls back to ip location when the position is unavailable', () => {
      component.getMyLocation();
      component.onLocationError(positionError(2));

      expect(service.getweather).toHaveBeenCalledWith({ city: 'auto:ip' });
      expect(component.approxReason).toBe('Could not find your exact location.');
    });

    it('ignores a gps error that arrives late', () => {
      component.getMyLocation();
      component.onLocationFound(position(28.6, 77.2, 20));
      service.getweather.mockClear();

      component.onLocationError(positionError(3));

      expect(service.getweather).not.toHaveBeenCalled();
      expect(component.isMyLocation).toBe(true);
    });

    it('falls back to ip location if the browser never answers', () => {
      vi.useFakeTimers();
      component.getMyLocation();

      vi.advanceTimersByTime(9999);
      expect(service.getweather).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(service.getweather).toHaveBeenCalledWith({ city: 'auto:ip' });
      expect(component.approxReason).toBe('Location took too long.');
      expect(component.loading).toBe(false);
    });

    it('cancels the safety timer once gps answers', () => {
      vi.useFakeTimers();
      component.getMyLocation();
      component.onLocationFound(position(28.6, 77.2, 20));
      service.getweather.mockClear();

      vi.advanceTimersByTime(20000);

      expect(service.getweather).not.toHaveBeenCalled();
    });

    it('uses ip location when the browser has no geolocation', () => {
      setGeolocation(undefined);

      component.getMyLocation();

      expect(service.getweather).toHaveBeenCalledWith({ city: 'auto:ip' });
      expect(component.approxReason).toBe('Your browser does not support location.');
    });
  });

  /* ---------------- Weather API ---------------- */

  describe('loadWeather', () => {
    it('stores the response and stops loading', () => {
      const data = mockWeather();
      service.getweather.mockReturnValue(of(data));

      component.loadWeather({ city: 'id:1125257' });

      expect(component.weather).toBe(data);
      expect(component.days.length).toBe(2);
      expect(component.hours.length).toBe(24);
      expect(component.loading).toBe(false);
      expect(component.errorMessage).toBe('');
      expect(component.lastParams).toEqual({ city: 'id:1125257' });
    });

    it('shows the error message from the api', () => {
      service.getweather.mockReturnValue(
        throwError(() => ({ error: { error: { code: 1006, message: 'No matching location found.' } } }))
      );

      component.loadWeather({ city: 'asdfgh' });

      expect(component.loading).toBe(false);
      expect(component.errorMessage).toBe('No matching location found.');
    });

    it('shows a generic message for network errors', () => {
      service.getweather.mockReturnValue(throwError(() => ({ status: 0 })));

      component.loadWeather({ city: 'Delhi' });

      expect(component.errorMessage).toBe('Something went wrong. Please try again.');
    });

    it('clears an old error when loading again', () => {
      service.getweather.mockReturnValueOnce(throwError(() => ({})));
      component.loadWeather({ city: 'Delhi' });

      component.loadWeather({ city: 'Delhi' });

      expect(component.errorMessage).toBe('');
      expect(component.weather).toBeDefined();
    });

    it('ignores an older response when a new request starts', () => {
      const first = new Subject<IWeatherResponse>();
      const second = new Subject<IWeatherResponse>();
      service.getweather.mockReturnValueOnce(first).mockReturnValueOnce(second);

      component.loadWeather({ city: 'Ludhiana' });
      component.loadWeather({ city: 'Mumbai' });

      const mumbai = mockWeather();
      mumbai.location.name = 'Mumbai';
      second.next(mumbai);

      const ludhiana = mockWeather();
      ludhiana.location.name = 'Ludhiana';
      first.next(ludhiana);

      expect(component.weather?.location.name).toBe('Mumbai');
    });
  });

  describe('getNext24Hours', () => {
    it('starts from the current hour and returns 24 hours', () => {
      const hours = component.getNext24Hours(mockWeather(14));

      expect(hours.length).toBe(24);
      expect(hours[0].time_epoch).toBe(DAY_START + 14 * HOUR);
      expect(hours[23].time_epoch).toBe(DAY_START + 37 * HOUR);
    });

    it('returns fewer hours near the end of the forecast', () => {
      const hours = component.getNext24Hours(mockWeather(40));

      expect(hours.length).toBe(8);
      expect(hours[0].time_epoch).toBe(DAY_START + 40 * HOUR);
    });
  });

  describe('refresh', () => {
    it('finds the location again when showing my location', () => {
      component.isMyLocation = true;

      component.refresh();

      expect(getCurrentPosition).toHaveBeenCalled();
    });

    it('finds the location again when showing the approximate location', () => {
      component.isApproxLocation = true;

      component.refresh();

      expect(getCurrentPosition).toHaveBeenCalled();
    });

    it('reloads the last searched city', () => {
      component.loadWeather({ city: 'id:999' });
      service.getweather.mockClear();

      component.refresh();

      expect(getCurrentPosition).not.toHaveBeenCalled();
      expect(service.getweather).toHaveBeenCalledWith({ city: 'id:999' });
    });
  });

  /* ---------------- Search ---------------- */

  describe('search', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      component.listenToSearchBox();
    });

    function type(text: string) {
      component.city = text;
      component.onSearchInput();
    }

    it('waits until typing stops before searching', () => {
      type('ch');
      type('cha');
      type('chan');

      vi.advanceTimersByTime(299);
      expect(service.searchLocations).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(service.searchLocations).toHaveBeenCalledTimes(1);
      expect(service.searchLocations).toHaveBeenCalledWith('chan');
      expect(component.suggestions).toEqual(PLACES);
    });

    it('trims the search text', () => {
      type('  delhi  ');
      vi.advanceTimersByTime(300);

      expect(service.searchLocations).toHaveBeenCalledWith('delhi');
    });

    it('does not search for less than 2 characters', () => {
      component.suggestions = PLACES;

      type('d');
      vi.advanceTimersByTime(300);

      expect(service.searchLocations).not.toHaveBeenCalled();
      expect(component.suggestions).toEqual([]);
    });

    it('drops results if the box was cleared before they arrived', () => {
      const response = new Subject<ISearchLocation[]>();
      service.searchLocations.mockReturnValue(response);

      type('delhi');
      vi.advanceTimersByTime(300);
      type('');
      response.next(PLACES);

      expect(component.suggestions).toEqual([]);
    });

    it('shows no suggestions when the search request fails', () => {
      service.searchLocations.mockReturnValue(throwError(() => new Error('offline')));

      type('delhi');
      vi.advanceTimersByTime(300);

      expect(component.suggestions).toEqual([]);

      // The stream keeps working after an error
      service.searchLocations.mockReturnValue(of(PLACES));
      type('mumbai');
      vi.advanceTimersByTime(300);

      expect(component.suggestions).toEqual(PLACES);
    });

    it('stops listening after the component is destroyed', () => {
      component.ngOnDestroy();

      type('delhi');
      vi.advanceTimersByTime(300);

      expect(service.searchLocations).not.toHaveBeenCalled();
    });
  });

  describe('selecting a city', () => {
    it('loads the selected place by id', () => {
      component.city = 'del';
      component.suggestions = PLACES;

      component.selectCity(PLACES[1]);

      expect(service.getweather).toHaveBeenCalledWith({ city: 'id:999' });
      expect(component.city).toBe('');
      expect(component.suggestions).toEqual([]);
      expect(component.isMyLocation).toBe(false);
      expect(component.isApproxLocation).toBe(false);
    });

    it('uses the first suggestion on Enter', () => {
      component.city = 'delhi';
      component.suggestions = PLACES;

      component.searchCity();

      expect(service.getweather).toHaveBeenCalledWith({ city: 'id:1125257' });
    });

    it('uses the typed text on Enter when there are no suggestions', () => {
      component.city = '  Shimla ';

      component.searchCity();

      expect(service.getweather).toHaveBeenCalledWith({ city: 'Shimla' });
    });

    it('does nothing on Enter with an empty box', () => {
      component.city = '   ';

      component.searchCity();

      expect(service.getweather).not.toHaveBeenCalled();
    });

    it('hides suggestions shortly after the box loses focus', () => {
      vi.useFakeTimers();
      component.suggestions = PLACES;

      component.hideSuggestions();
      expect(component.suggestions).toEqual(PLACES);

      vi.advanceTimersByTime(200);
      expect(component.suggestions).toEqual([]);
    });
  });

  /* ---------------- Theme ---------------- */

  describe('theme', () => {
    it('starts with the light theme', () => {
      expect(component.theme).toBe('light');
    });

    it('switches between light and dark and saves the choice', () => {
      component.toggleTheme();
      expect(component.theme).toBe('dark');
      expect(localStorage.getItem('theme')).toBe('dark');

      component.toggleTheme();
      expect(component.theme).toBe('light');
      expect(localStorage.getItem('theme')).toBe('light');
    });

    it('loads the saved theme', () => {
      component.showThemeToggle = true;
      localStorage.setItem('theme', 'dark');

      component.loadSavedTheme();

      expect(component.theme).toBe('dark');
    });

    it('ignores an invalid saved value', () => {
      component.showThemeToggle = true;
      localStorage.setItem('theme', 'purple');

      component.loadSavedTheme();

      expect(component.theme).toBe('light');
    });

    it('ignores the saved theme when the feature flag is off', () => {
      component.showThemeToggle = false;
      localStorage.setItem('theme', 'dark');

      component.loadSavedTheme();

      expect(component.theme).toBe('light');
    });
  });

  /* ---------------- Template helpers ---------------- */

  describe('helpers', () => {
    it('rounds the temperature in the selected unit', () => {
      component.unit = 'C';
      expect(component.temp(20.6, 69.1)).toBe(21);

      component.unit = 'F';
      expect(component.temp(20.6, 69.1)).toBe(69);
    });

    it('returns the larger https icon', () => {
      expect(component.icon('//cdn.weatherapi.com/weather/64x64/day/113.png')).toBe(
        'https://cdn.weatherapi.com/weather/128x128/day/113.png'
      );
    });

    it('converts api time to iso format', () => {
      expect(component.toDate('2026-12-12 14:00')).toBe('2026-12-12T14:00');
    });

    it.each([
      [0, 'Low'],
      [2.9, 'Low'],
      [3, 'Moderate'],
      [5.9, 'Moderate'],
      [6, 'High'],
      [8, 'Very high'],
      [10.9, 'Very high'],
      [11, 'Extreme'],
    ])('uv %s is %s', (uv, label) => {
      expect(component.getUvText(uv)).toBe(label);
    });

    it.each([
      [1, 'Good'],
      [2, 'Moderate'],
      [3, 'Unhealthy for sensitive people'],
      [4, 'Unhealthy'],
      [5, 'Very unhealthy'],
      [6, 'Hazardous'],
      [0, 'Unknown'],
      [7, 'Unknown'],
    ])('aqi index %s is %s', (index, label) => {
      expect(component.getAqiText(index)).toBe(label);
    });
  });

  describe('getTheme', () => {
    function themeFor(condition: string, isDay = 1) {
      component.weather = mockWeather(14, condition, isDay);
      return component.getTheme();
    }

    it('uses the night theme before data loads', () => {
      expect(component.getTheme()).toBe('theme-night');
    });

    it.each([
      ['Sunny', 1, 'theme-clear'],
      ['Clear', 0, 'theme-night'],
      ['Partly cloudy', 1, 'theme-cloudy'],
      ['Overcast', 0, 'theme-cloudy-night'],
      ['Light rain shower', 1, 'theme-rain'],
      ['Patchy light drizzle', 0, 'theme-rain'],
      ['Thundery outbreaks possible', 1, 'theme-storm'],
      ['Moderate or heavy rain with thunder', 1, 'theme-storm'],
      ['Light snow', 1, 'theme-snow'],
      ['Light sleet', 0, 'theme-snow'],
      ['Ice pellets', 1, 'theme-snow'],
      ['Mist', 1, 'theme-fog'],
      ['Freezing fog', 0, 'theme-fog'],
    ])('"%s" (is_day=%s) uses %s', (condition, isDay, expected) => {
      expect(themeFor(condition as string, isDay as number)).toBe(expected);
    });
  });

  /* ---------------- Rendering ---------------- */

  describe('template', () => {
    // First render runs ngOnInit; GPS stays pending because the browser mock never answers
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('shows the loading text while finding the location', () => {
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Finding your exact location');
    });

    it('renders the location and temperature after loading', async () => {
      component.loadWeather({ city: 'id:1125257' });
      await fixture.whenStable();

      const html = fixture.nativeElement as HTMLElement;
      expect(html.textContent).toContain('New Delhi');
      expect(html.textContent).toContain('21');
    });

    it('renders the error message', async () => {
      service.getweather.mockReturnValue(
        throwError(() => ({ error: { error: { message: 'API key is invalid.' } } }))
      );
      component.loadWeather({ city: 'Delhi' });
      await fixture.whenStable();

      expect((fixture.nativeElement as HTMLElement).textContent).toContain('API key is invalid.');
    });
  });
});
