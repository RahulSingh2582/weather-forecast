import { TestBed } from '@angular/core/testing';
import { NEVER } from 'rxjs';
import { App } from './app';
import { WeatherService } from './weather-service';

describe('App', () => {
  beforeEach(async () => {
    // Keep the weather request pending so no real API call is made
    const service = { getweather: () => NEVER, searchLocations: () => NEVER };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: WeatherService, useValue: service }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the weather page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-weather')).not.toBeNull();
    expect(compiled.querySelector('h1')?.textContent).toContain('Weather Forecast');
  });
});
