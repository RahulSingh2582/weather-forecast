# Weather Forecast

A responsive weather app built with Angular. It detects your location automatically and shows live conditions, a 24-hour and 3-day forecast, air quality, and sunrise/sunset times. You can also search for any city in the world.

![Light theme](docs/screenshot-light.png)

## Features

- **Live location**: uses the browser's GPS and shows how accurate the location is. If GPS is blocked or slow, it falls back to an approximate IP-based location instead of getting stuck.
- **City search** with autocomplete. Results are looked up by location ID, so "Delhi" doesn't end up in Canada.
- **Current weather**: temperature, feels like, high/low, humidity, wind (with direction), UV index, visibility, pressure, precipitation and cloud cover
- **Next 24 hours** and **3-day forecast**, with chance of rain
- **Air quality**: US EPA index plus PM2.5, PM10, O₃, NO₂, SO₂ and CO
- **Sun & moon**: sunrise, sunset, moonrise, moonset and moon phase
- **Weather alerts**, when the API reports any
- **°C / °F** toggle
- **Light / dark theme**, behind a feature flag
- Hero card colour changes with the weather (clear, night, cloudy, rain, storm, snow, fog)
- Works on phone, tablet and desktop

| Dark theme |
|---|
| ![Dark theme](docs/screenshot-dark.png) |

## Tech stack

- Angular 21 (standalone components, zoneless change detection)
- TypeScript
- RxJS
- SCSS
- [WeatherAPI.com](https://www.weatherapi.com/)

## Getting started

### Prerequisites

- Node.js 20 or later
- A free API key from [weatherapi.com](https://www.weatherapi.com/signup.aspx)

### Setup

```bash
git clone <repo-url>
cd Weather-app
npm install
```

The environment files are not committed because they contain the API key. Create them from the template:

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
cp src/environments/environment.example.ts src/environments/environment.qa.ts
cp src/environments/environment.example.ts src/environments/environment.prod.ts
```

Then open each file and replace `YOUR_WEATHER_API_KEY` with your key.

### Run

```bash
ng serve
```

Open `http://localhost:4200` and allow location access when the browser asks.

## Environments

| Environment | File | Command |
|---|---|---|
| Development | `environment.ts` | `ng serve` |
| QA | `environment.qa.ts` | `ng serve --configuration qa` / `ng build --configuration qa` |
| Production | `environment.prod.ts` | `ng build` |

The right file is swapped in at build time using `fileReplacements` in `angular.json`.

### Feature flags

Features can be turned on or off per environment without changing code:

```ts
features: {
  themeToggle: true, // shows the light/dark theme button
},
```

## Deployment (Vercel)

Environment files are not in git, so they are created during the build by `scripts/set-env.mjs` (runs automatically before `npm run build`).

1. In Vercel go to **Project → Settings → Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `WEATHER_API_KEY` | your WeatherAPI key |
   | `FEATURE_THEME_TOGGLE` | optional, `false` to hide the theme button |

2. Build command: `npm run build`, output directory: `dist/Weather-app/browser`.
3. Redeploy.

## Project structure

```
src/
├── app/
│   ├── weather/
│   │   ├── weather.ts          # component logic (location, search, theme)
│   │   ├── weather.html        # template
│   │   ├── weather.scss        # styles and themes
│   │   └── weather.modal.ts    # API response types
│   └── weather-service.ts      # WeatherAPI requests
├── environments/               # API config and feature flags
└── index.html                  # SEO meta tags and fonts
```

## Notes

- Location only works on `https://` or `localhost`. When testing on a phone over the local network, run `ng serve --ssl --host 0.0.0.0`.
- Laptops don't have a GPS chip, so accuracy depends on Wi-Fi and the operating system's location settings.
- The free WeatherAPI plan returns a maximum of 3 forecast days.
- Keeping the key out of Git stops it being published on GitHub. It is still visible in the browser's network requests, as with any frontend-only app.

## Author

**Rahul Singh**

Weather data by [WeatherAPI.com](https://www.weatherapi.com/).
