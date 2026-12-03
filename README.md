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

| Output | What it shows |
| --- | --- |
| Toronto overview | The default city, current weather, day's range and hourly forecast |
| City search | The updated weather for London after using the search |
| Weather highlights and forecast | The weather measurements and seven-day temperatures |
| Postman geocoding | A successful city search, including location coordinates |
| Postman forecast | A successful forecast with current, hourly and daily objects |

<!-- Add the captured lab evidence from docs/screenshots here. -->

## Credits

- Toronto skyline photo by [Derek Sutton on Unsplash](https://unsplash.com/photos/city-skyline-during-night-time-ThcVmPNlDzA).
- Weather data from [Open-Meteo](https://open-meteo.com/), weather icons from [Lucide](https://lucide.dev/), and type set in DM Sans.
