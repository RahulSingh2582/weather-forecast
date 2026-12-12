import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, of } from 'rxjs';
import { catchError, debounceTime, switchMap } from 'rxjs/operators';
import { WeatherService } from '../weather-service';
import { Hour, IforecastDay, ISearchLocation, IWeatherResponse } from './weather.modal';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-weather',
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './weather.html',
  styleUrls: ['./weather.scss'],
})
export class Weather implements OnInit, OnDestroy {
  @Input() parentName: string = '';

  developerName: string = 'Rahul Singh';
  currentYear: number = new Date().getFullYear();

  // Weather data
  weather?: IWeatherResponse;
  hours: Hour[] = [];
  days: IforecastDay[] = [];

  // UI state
  loading: boolean = true;
  loadingText: string = '';
  errorMessage: string = '';
  unit: 'C' | 'F' = 'C';

  // Location state
  isMyLocation: boolean = false;
  isApproxLocation: boolean = false; // IP-based fallback when GPS is unavailable
  approxReason: string = '';
  waitingForGps: boolean = false;
  accuracyText: string = '';
  accuracyKm: number = 0;
  lastParams: { city?: string; lat?: number; lon?: number } = {};

  // Theme (button visibility controlled by feature flag)
  showThemeToggle: boolean = environment.features.themeToggle;
  theme: 'dark' | 'light' = 'light';

  // Search
  city: string = '';
  suggestions: ISearchLocation[] = [];
  private searchText = new Subject<string>();

  private searchSubscription?: Subscription;
  private weatherSubscription?: Subscription;
  private gpsTimer?: ReturnType<typeof setTimeout>;

  // App is zoneless, so the view is refreshed manually with detectChanges()
  constructor(private weatherService: WeatherService, private cd: ChangeDetectorRef) { }

  ngOnInit() {
    this.loadSavedTheme();
    this.getMyLocation();
    this.listenToSearchBox();
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    if (this.weatherSubscription) {
      this.weatherSubscription.unsubscribe();
    }
    clearTimeout(this.gpsTimer);
  }

  /* ---------------- Location ---------------- */

  /** Gets the user's GPS location. Falls back to IP location if GPS fails or is too slow. */
  getMyLocation() {
    this.loading = true;
    this.loadingText = 'Finding your exact location…';
    this.errorMessage = '';
    this.waitingForGps = true;
    this.cd.detectChanges();

    if (!navigator.geolocation) {
      this.useApproxLocation('Your browser does not support location.');
      return;
    }

    // Fallback in case the browser never responds (e.g. permission prompt is hidden)
    this.gpsTimer = setTimeout(() => {
      this.useApproxLocation('Location took too long.');
    }, 10000);

    const options = {
      enableHighAccuracy: true,
      maximumAge: 60000,
      timeout: 10000,
    };

    navigator.geolocation.getCurrentPosition(
      (position) => this.onLocationFound(position),
      (error) => this.onLocationError(error),
      options
    );
  }

  onLocationFound(position: GeolocationPosition) {
    // Ignore late responses (user may have already searched a city)
    if (!this.waitingForGps) {
      return;
    }
    this.stopWaitingForGps();
    this.isMyLocation = true;
    this.isApproxLocation = false;

    const metres = Math.round(position.coords.accuracy);
    this.accuracyKm = metres / 1000;
    if (metres < 1000) {
      this.accuracyText = metres + ' m';
    } else {
      this.accuracyText = Math.round(this.accuracyKm) + ' km';
    }

    this.loadWeather({
      lat: position.coords.latitude,
      lon: position.coords.longitude,
    });
  }

  onLocationError(error: GeolocationPositionError) {
    if (!this.waitingForGps) {
      return;
    }
    if (error.code === error.PERMISSION_DENIED) {
      this.useApproxLocation('Location permission is blocked.');
    } else {
      this.useApproxLocation('Could not find your exact location.');
    }
  }

  useApproxLocation(reason: string) {
    this.stopWaitingForGps();
    this.isMyLocation = false;
    this.isApproxLocation = true;
    this.approxReason = reason;
    this.loadWeather({ city: 'auto:ip' });
  }

  stopWaitingForGps() {
    this.waitingForGps = false;
    clearTimeout(this.gpsTimer);
  }

  /* ---------------- Weather API ---------------- */

  /**
   * Loads weather for coordinates or a city.
   * @example loadWeather({ lat: 28.6, lon: 77.2 })
   * @example loadWeather({ city: 'id:1125257' })
   */
  loadWeather(params: { city?: string; lat?: number; lon?: number }) {
    this.loading = true;
    this.loadingText = 'Getting the latest weather…';
    this.errorMessage = '';
    this.lastParams = params;
    this.cd.detectChanges();

    // Cancel any previous request so an older response can't overwrite a newer one
    if (this.weatherSubscription) {
      this.weatherSubscription.unsubscribe();
    }

    this.weatherSubscription = this.weatherService.getweather(params).subscribe({
      next: (data) => {
        this.weather = data;
        this.days = data.forecast.forecastday;
        this.hours = this.getNext24Hours(data);
        this.loading = false;
        this.cd.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        if (err.error && err.error.error) {
          this.errorMessage = err.error.error.message;
        } else {
          this.errorMessage = 'Something went wrong. Please try again.';
        }
        this.cd.detectChanges();
      },
    });
  }

  /** API returns hours from midnight; keep only the next 24 from the current hour. */
  getNext24Hours(data: IWeatherResponse): Hour[] {
    let allHours: Hour[] = [];
    for (const day of data.forecast.forecastday) {
      allHours = allHours.concat(day.hour);
    }

    const now = data.location.localtime_epoch;
    const upcoming = allHours.filter((hour) => hour.time_epoch > now - 3600);

    return upcoming.slice(0, 24);
  }

  refresh() {
    if (this.isMyLocation || this.isApproxLocation) {
      this.getMyLocation();
    } else {
      this.loadWeather(this.lastParams);
    }
  }

  /* ---------------- Search ---------------- */

  /** Fetches city suggestions 300ms after the user stops typing. */
  listenToSearchBox() {
    this.searchSubscription = this.searchText
      .pipe(
        debounceTime(300),
        switchMap((text) =>
          this.weatherService.searchLocations(text).pipe(catchError(() => of([])))
        )
      )
      .subscribe((list) => {
        // Search box was cleared before the response arrived
        if (this.city.trim().length < 2) {
          return;
        }
        this.suggestions = list;
        this.cd.detectChanges();
      });
  }

  onSearchInput() {
    const text = this.city.trim();

    if (text.length < 2) {
      this.suggestions = [];
      return;
    }
    this.searchText.next(text);
  }

  /** Uses the location id instead of the name to avoid ambiguous matches. */
  selectCity(place: ISearchLocation) {
    this.showSearchedCity('id:' + place.id);
  }

  /** On Enter, prefers the first suggestion over the raw text. */
  searchCity() {
    const text = this.city.trim();

    if (this.suggestions.length > 0) {
      this.showSearchedCity('id:' + this.suggestions[0].id);
    } else if (text !== '') {
      this.showSearchedCity(text);
    }
  }

  showSearchedCity(city: string) {
    this.stopWaitingForGps();
    this.isMyLocation = false;
    this.isApproxLocation = false;
    this.city = '';
    this.suggestions = [];
    this.loadWeather({ city: city });
  }

  // Delay lets a click on a suggestion register before the list closes
  hideSuggestions() {
    setTimeout(() => {
      this.suggestions = [];
      this.cd.detectChanges();
    }, 200);
  }

  /* ---------------- Theme ---------------- */

  toggleTheme() {
    if (this.theme === 'dark') {
      this.theme = 'light';
    } else {
      this.theme = 'dark';
    }
    localStorage.setItem('theme', this.theme);
  }

  loadSavedTheme() {
    if (!this.showThemeToggle) {
      return;
    }
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') {
      this.theme = saved;
    }
  }

  /* ---------------- Template helpers ---------------- */

  temp(celsius: number, fahrenheit: number): number {
    if (this.unit === 'C') {
      return Math.round(celsius);
    }
    return Math.round(fahrenheit);
  }

  /** Converts the API icon URL to https and the larger 128px version. */
  icon(url: string): string {
    return 'https:' + url.replace('64x64', '128x128');
  }

  /** Converts "yyyy-MM-dd HH:mm" to ISO format for the date pipe. */
  toDate(text: string): string {
    return text.replace(' ', 'T');
  }

  /** Returns the CSS class for the hero card based on current conditions. */
  getTheme(): string {
    if (!this.weather) {
      return 'theme-night';
    }

    const text = this.weather.current.condition.text.toLowerCase();
    const isDay = this.weather.current.is_day === 1;

    if (text.includes('thunder')) return 'theme-storm';
    if (text.includes('snow') || text.includes('sleet') || text.includes('ice')) return 'theme-snow';
    if (text.includes('rain') || text.includes('drizzle') || text.includes('shower')) return 'theme-rain';
    if (text.includes('fog') || text.includes('mist')) return 'theme-fog';

    if (text.includes('cloud') || text.includes('overcast')) {
      return isDay ? 'theme-cloudy' : 'theme-cloudy-night';
    }
    return isDay ? 'theme-clear' : 'theme-night';
  }

  getUvText(uv: number): string {
    if (uv < 3) return 'Low';
    if (uv < 6) return 'Moderate';
    if (uv < 8) return 'High';
    if (uv < 11) return 'Very high';
    return 'Extreme';
  }

  /** Maps the US EPA index (1–6) to a label. */
  getAqiText(index: number): string {
    const levels = ['Good', 'Moderate', 'Unhealthy for sensitive people', 'Unhealthy', 'Very unhealthy', 'Hazardous'];
    return levels[index - 1] || 'Unknown';
  }
}
