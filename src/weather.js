import { Observable, Subject, catchError, map, of, startWith, switchMap, timeout } from 'rxjs';
import { useEffect, useState } from 'react';

export const initialPlace = {
  id: 6167865, name: 'Toronto', admin1: 'Ontario', country: 'Canada',
  latitude: 43.7001, longitude: -79.4163,
};

const currentFields = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'is_day',
  'weather_code', 'cloud_cover', 'precipitation', 'pressure_msl', 'surface_pressure',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m',
];
const hourlyFields = ['temperature_2m', 'weather_code', 'is_day', 'precipitation_probability', 'visibility'];
const dailyFields = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'sunrise', 'sunset', 'uv_index_max', 'precipitation_probability_max',
];

export function forecastUrl(place) {
  const params = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude, timezone: 'auto',
    forecast_days: '7', current: currentFields.join(','),
    hourly: hourlyFields.join(','), daily: dailyFields.join(','),
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

export function geocodingUrl(query) {
  const params = new URLSearchParams({ name: query, count: '5', language: 'en', format: 'json' });
  return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

async function requestJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('The weather service is temporarily unavailable.');
  return response.json();
}

export async function searchPlaces(query, signal) {
  const result = await requestJson(geocodingUrl(query), signal);
  return Array.isArray(result.results)
    ? result.results.filter((place) => Number.isFinite(place.latitude) && Number.isFinite(place.longitude))
    : [];
}

function forecast$(place) {
  return new Observable((subscriber) => {
    const controller = new AbortController();
    requestJson(forecastUrl(place), controller.signal).then((data) => {
      if (!data.current || !data.hourly?.time?.length || !data.daily?.time?.length) {
        throw new Error('The forecast for this location is incomplete.');
      }
      subscriber.next(data);
      subscriber.complete();
    }).catch((error) => subscriber.error(error));
    return () => controller.abort();
  });
}

export function useWeather(place, retry) {
  const [updates] = useState(() => new Subject());
  const [state, setState] = useState({ status: 'loading', result: null });
  useEffect(() => {
    const subscription = updates.pipe(
      switchMap((selectedPlace) => forecast$(selectedPlace).pipe(
        timeout(15000),
        map((data) => ({ status: 'success', result: { place: selectedPlace, data } })),
        catchError(() => of({ status: 'error' })),
        startWith({ status: 'loading' }),
      )),
    ).subscribe((next) => {
      setState((previous) => ({ ...previous, ...next }));
    });
    return () => subscription.unsubscribe();
  }, [updates]);
  useEffect(() => { updates.next(place); }, [place, retry, updates]);
  return state;
}

export function condition(code, daylight = true) {
  if (code === 0) return { label: 'Clear sky', slug: daylight ? 'sun' : 'moon', theme: daylight ? 'clear' : 'night' };
  if (code === 1 || code === 2) {
    return { label: code === 1 ? 'Mostly clear' : 'Partly cloudy', slug: daylight ? 'cloud-sun' : 'cloud-moon', theme: daylight ? 'clear' : 'night' };
  }
  if (code === 3) return { label: 'Overcast', slug: 'cloud', theme: 'clouds' };
  if (code === 45 || code === 48) return { label: 'Fog', slug: 'fog', theme: 'clouds' };
  if ([51, 53, 55, 56, 57].includes(code)) {
    return { label: code >= 56 ? 'Freezing drizzle' : 'Drizzle', slug: 'drizzle', theme: 'rain' };
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    const label = code === 66 || code === 67 ? 'Freezing rain' : code >= 80 ? 'Rain showers' : 'Rain';
    return { label, slug: 'rain', theme: 'rain' };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { label: code >= 85 ? 'Snow showers' : 'Snow', slug: 'snow', theme: 'snow' };
  }
  if ([95, 96, 99].includes(code)) {
    return { label: code === 95 ? 'Thunderstorm' : 'Thunderstorm with hail', slug: 'storm', theme: 'rain' };
  }
  return { label: 'Condition unavailable', slug: 'cloud', theme: 'clouds' };
}

const number = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 });
export const quantity = (value, unit = '') => Number.isFinite(value)
  ? `${number.format(value)}${unit}`
  : '—';
export const degrees = (value, units, suffix = false) => Number.isFinite(value)
  ? `${Math.round(units === 'F' ? value * 9 / 5 + 32 : value)}°${suffix ? units : ''}`.replace('-', '−')
  : '—';
export const speed = (value, units) => quantity(
  Number.isFinite(value) && units === 'F' ? value / 1.609344 : value,
  units === 'F' ? ' mph' : ' km/h',
);
export const distance = (metres, units) => quantity(
  Number.isFinite(metres) ? metres / (units === 'F' ? 1609.344 : 1000) : metres,
  units === 'F' ? ' mi' : ' km',
);
export const locationLabel = (place) => [place.admin1, place.country].filter(Boolean).join(', ');
export function direction(degrees) {
  if (!Number.isFinite(degrees)) return '—';
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8];
}

export function clockLabel(time) {
  if (!time?.includes('T')) return '—';
  const [hour, minute] = time.split('T')[1].split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function dateLabel(date, options) {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-CA', { ...options, timeZone: 'UTC' }).format(new Date(`${date.slice(0, 10)}T12:00:00Z`));
}

export function nearestHour(data) {
  const past = data.hourly.time.findLastIndex((time) => time <= data.current.time);
  return Math.max(past, 0);
}
