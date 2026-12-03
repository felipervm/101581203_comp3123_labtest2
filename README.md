# Skyline Weather

**COMP 3123 · Lab Test 2**  
Project `101581203_comp3123_labtest2`

[Open the published app](https://felipervm.github.io/101581203_comp3123_labtest2/)

Skyline Weather is a React dashboard for current weather, the next eight hours, and a seven-day forecast. It opens on Toronto. Search updates the dashboard to the best-matching city and offers other matches when available. The units switch converts temperature, wind speed and visibility without another API request.

## Run locally

Requires Node.js 20.19+ or 22.12+ and npm.

```bash
npm ci
npm run dev
```

Open the local address displayed by Vite. Use `npm run build` to create the production site in `dist/`, or `npm run preview` to preview a production build. GitHub Actions publishes the static build to GitHub Pages from `main`.

## Data and React

- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) resolves city names to latitude and longitude.
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs) returns current measurements, hourly weather and daily summaries. A free-tier academic use requires no API key.
- The reference JSON in the instructions describes OpenWeatherMap's schema. This project uses Open-Meteo as the alternative weather API and maps its WMO weather codes to condition labels, icons and card themes.
- `CitySearch` uses state for the query, alternate matches and error messages. `App` passes the selected place, forecast data and units to display components through props.
- `useWeather` subscribes in an effect to an RxJS stream. `switchMap` cancels a stale forecast request when a new city is selected. Each request uses `fetch` with an abort signal. The hook unsubscribes on unmount.
- Times are shown in the selected city's time zone. The dashboard shows current model conditions and forecasts; values change as the API updates.
- The photo backdrop appears only for Toronto. Other cities use a condition theme and icon.

## Postman

Import `postman/skyline-weather.postman_collection.json`. The two requests demonstrate a **London geocoding lookup** and a **Toronto forecast**. Both include checks for HTTP 200 and the response fields used by the app. No environment or credentials are required.

## Screenshots

### Toronto overview

The default dashboard shows current weather, the day's range, sunrise and sunset, and the next eight hours.

![Toronto overview with current weather, daylight and the hourly forecast](docs/screenshots/01-toronto.png)

### City search and Fahrenheit

London, Ontario is selected and the dashboard displays Fahrenheit.

![London, Ontario weather after changing cities and selecting Fahrenheit](docs/screenshots/02-london-search.png)

### Weather highlights and forecast

The lower dashboard shows detailed weather measurements and the seven-day forecast.

![Weather highlights and the seven-day forecast for London, Ontario](docs/screenshots/03-weather-details.png)

### Postman geocoding

The search returned HTTP 200 and geographic fields. The first result shown is London, United Kingdom.

![Postman geocoding response with HTTP 200, London, and its latitude and longitude](docs/screenshots/04-postman-geocoding.png)

### Postman forecast

The Toronto forecast returned HTTP 200 with current, hourly and daily weather data.

![Postman Toronto forecast response with HTTP 200 and the current, hourly and daily fields](docs/screenshots/05-postman-forecast.png)

## Credits

- Toronto skyline photo by [Derek Sutton on Unsplash](https://unsplash.com/photos/city-skyline-during-night-time-ThcVmPNlDzA).
- Weather data from [Open-Meteo](https://open-meteo.com/), weather icons from [Lucide](https://lucide.dev/), and type set in DM Sans.
