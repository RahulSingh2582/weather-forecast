import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { WeatherService } from './weather-service';
import { ISearchLocation } from './weather/weather.modal';
import { environment } from '../environments/environment';

describe('WeatherService', () => {
  let service: WeatherService;
  let http: HttpTestingController;

  const baseUrl = environment.weatherApiBaseUrl;
  const key = environment.weatherApiKey;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(WeatherService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getweather', () => {
    it('builds the forecast url for a city name', () => {
      service.getweather({ city: 'Delhi' }).subscribe();

      const req = http.expectOne(
        `${baseUrl}/forecast.json?key=${key}&days=7&aqi=yes&alerts=yes&q=Delhi`
      );
      expect(req.request.method).toBe('GET');
      req.flush({});
    });

    it('encodes special characters in the city', () => {
      service.getweather({ city: 'São Paulo' }).subscribe();

      const req = http.expectOne((r) => r.url.startsWith(`${baseUrl}/forecast.json`));
      expect(req.request.url).toContain('&q=S%C3%A3o%20Paulo');
      req.flush({});
    });

    it('supports location ids and auto:ip', () => {
      service.getweather({ city: 'id:1125257' }).subscribe();
      service.getweather({ city: 'auto:ip' }).subscribe();

      const requests = http.match((r) => r.url.startsWith(`${baseUrl}/forecast.json`));
      expect(requests.length).toBe(2);
      expect(requests[0].request.url).toContain('&q=id%3A1125257');
      expect(requests[1].request.url).toContain('&q=auto%3Aip');
      requests.forEach((r) => r.flush({}));
    });

    it('builds the forecast url for coordinates', () => {
      service.getweather({ lat: 28.61, lon: 77.2 }).subscribe();

      const req = http.expectOne(
        `${baseUrl}/forecast.json?key=${key}&days=7&aqi=yes&alerts=yes&q=28.61,77.2`
      );
      req.flush({});
    });

    it('accepts zero as a valid coordinate', () => {
      service.getweather({ lat: 0, lon: 0 }).subscribe();

      const req = http.expectOne((r) => r.url.endsWith('&q=0,0'));
      req.flush({});
    });

    it('uses a custom number of days', () => {
      service.getweather({ city: 'Pune', days: 3 }).subscribe();

      const req = http.expectOne((r) => r.url.includes('&days=3&'));
      req.flush({});
    });

    it('prefers the city when both city and coordinates are given', () => {
      service.getweather({ city: 'Mumbai', lat: 1, lon: 2 }).subscribe();

      const req = http.expectOne((r) => r.url.endsWith('&q=Mumbai'));
      req.flush({});
    });

    it('returns an error without a city or coordinates', () => {
      let message = '';
      service.getweather({ lat: 28.6 }).subscribe({
        error: (err: Error) => (message = err.message),
      });

      expect(message).toBe('city and coordinates are required');
      http.expectNone(() => true);
    });

    it('returns the api response', () => {
      let result: unknown;
      service.getweather({ city: 'Delhi' }).subscribe((data) => (result = data));

      const body = { location: { name: 'New Delhi' } };
      http.expectOne(() => true).flush(body);

      expect(result).toEqual(body);
    });
  });

  describe('searchLocations', () => {
    it('builds the search url and returns the list', () => {
      const places: ISearchLocation[] = [
        { id: 1, name: 'Chandigarh', region: 'Chandigarh', country: 'India', lat: 30.7, lon: 76.8, url: 'chandigarh-india' },
      ];
      let result: ISearchLocation[] = [];

      service.searchLocations('chandi garh').subscribe((list) => (result = list));

      const req = http.expectOne(`${baseUrl}/search.json?key=${key}&q=chandi%20garh`);
      expect(req.request.method).toBe('GET');
      req.flush(places);

      expect(result).toEqual(places);
    });

    it('passes http errors to the caller', () => {
      let status = 0;
      service.searchLocations('xx').subscribe({
        error: (err) => (status = err.status),
      });

      http.expectOne(() => true).flush({}, { status: 401, statusText: 'Unauthorized' });

      expect(status).toBe(401);
    });
  });
});
