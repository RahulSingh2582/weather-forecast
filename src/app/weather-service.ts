import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { IWeatherResponse, ISearchLocation } from './weather/weather.modal';
import { environment } from '../environments/environment';

/**
 * Handles all requests to WeatherAPI.com.
 * API key and base URL are read from the environment config.
 */
@Injectable({
  providedIn: 'root',
})
export class WeatherService {
  private apiKey = environment.weatherApiKey;
  private BaseUrl = `${environment.weatherApiBaseUrl}/forecast.json`;
  private SearchUrl = `${environment.weatherApiBaseUrl}/search.json`;

  constructor(private http: HttpClient) { }

  /**
   * Returns current weather, forecast, air quality and alerts.
   * Accepts either a city (name, "id:<id>" or "auto:ip") or lat/lon.
   */
  public getweather(params: { city?: string; lat?: number; lon?: number; days?: number }): Observable<IWeatherResponse> {
    let url = this.BaseUrl + `?key=${this.apiKey}&days=${params.days ?? 7}&aqi=yes&alerts=yes`;
    if (params.city) {
      url += `&q=${encodeURIComponent(params.city)}`;
    } else if (params.lat !== undefined && params.lon !== undefined) {
      url += `&q=${params.lat},${params.lon}`;
    } else {
      return throwError(() => new Error('city and coordinates are required'));
    }
    return this.http.get<IWeatherResponse>(url);
  }

  /** Returns matching locations for the search autocomplete. */
  public searchLocations(query: string): Observable<ISearchLocation[]> {
    const url = `${this.SearchUrl}?key=${this.apiKey}&q=${encodeURIComponent(query)}`;
    return this.http.get<ISearchLocation[]>(url);
  }
}
