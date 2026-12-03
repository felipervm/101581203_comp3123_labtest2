import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain,
  CloudSnow, CloudSun, Droplets, Eye, Gauge, Globe2, MapPin, Moon, Search, Sun,
  Sunrise, Sunset, Thermometer, Wind, X,
} from 'lucide-react';
import {
  clockLabel, condition, dateLabel, degrees, direction, distance, initialPlace,
  locationLabel, nearestHour, quantity, searchPlaces, speed, useWeather,
} from './weather';

const icons = {
  sun: Sun, moon: Moon, cloud: Cloud, 'cloud-sun': CloudSun, 'cloud-moon': CloudMoon,
  fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning,
};
const shortcuts = ['Toronto', 'Vancouver', 'New York', 'London'];

function WeatherIcon({ code, day, size = 25 }) {
  const { slug, label } = condition(code, day);
  const Icon = icons[slug];
  return <Icon className={`weather-icon weather-icon--${slug}`} size={size} strokeWidth={1.6} role="img" aria-label={label} />;
}

function TopBar({ units, onUnits }) {
  return (
    <header className="top-bar">
      <a className="wordmark" href="./" aria-label="Skyline Weather home">
        <span className="brand-icon"><CloudSun size={21} strokeWidth={1.9} /></span>
        <span>Skyline<span className="wordmark-accent">.</span></span>
      </a>
      <div className="switch" role="group" aria-label="Units">
        {['C', 'F'].map((unit) => (
          <button type="button" className={units === unit ? 'selected' : ''} key={unit}
            aria-pressed={units === unit} onClick={() => onUnits(unit)}>°{unit}</button>
        ))}
      </div>
    </header>
  );
}

function CitySearch({ onPlace }) {
  const [query, setQuery] = useState(initialPlace.name);
  const [options, setOptions] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const activeRequest = useRef(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  function choose(place) {
    setQuery(place.name);
    setOptions([]);
    setMessage('');
    onPlace(place);
  }

  async function submit(value) {
    activeRequest.current?.abort();
    const term = value.trim();
    setQuery(term);
    setOptions([]);
    setMessage('');
    if (term.length < 2) {
      setLoading(false);
      setMessage('Enter at least two characters to find a city.');
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    const timer = setTimeout(() => {
      if (activeRequest.current === controller) {
        setMessage('The city search timed out. Please try again.');
        setLoading(false);
      }
      controller.abort();
    }, 12000);
    try {
      const results = await searchPlaces(term, controller.signal);
      if (controller.signal.aborted) return;
      if (!results.length) {
        setMessage(`No cities found for “${term}”. Try another spelling.`);
        return;
      }
      choose(results[0]);
      setOptions(results.slice(1));
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error.message || 'City search failed. Please try again.');
    } finally {
      clearTimeout(timer);
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return (
    <section className="intro" aria-label="City search">
      <div>
        <p className="kicker"><span className="dot" /> LIVE WEATHER</p>
        <h1>Weather at a glance.</h1>
      </div>
      <div className="search-area">
        <form className="search" onSubmit={(event) => { event.preventDefault(); submit(query); }}>
          <Search size={20} aria-hidden="true" />
          <label className="sr-only" htmlFor="city">Search for a city</label>
          <input id="city" type="search" placeholder="Search any city" value={query} autoComplete="off"
            onChange={(event) => {
              activeRequest.current?.abort();
              setLoading(false);
              setQuery(event.target.value);
              setOptions([]);
              setMessage('');
            }} />
          <button type="submit">{loading ? 'Searching' : 'Search'}<ArrowUpRight size={16} aria-hidden="true" /></button>
        </form>
        {message && <p className="search-message" role="status">{message}</p>}
        {options.length > 0 && (
          <div className="search-options">
            <header>Other matches <button type="button" onClick={() => setOptions([])} aria-label="Close other matches"><X size={16} /></button></header>
            <ul>{options.map((place) => (
              <li key={place.id}><button type="button" onClick={() => choose(place)}>
                <MapPin size={16} /> <span><strong>{place.name}</strong> {locationLabel(place)}</span>
              </button></li>
            ))}</ul>
          </div>
        )}
        <div className="shortcuts" aria-label="Popular cities">
          {shortcuts.map((city) => <button type="button" key={city} onClick={() => submit(city)}>{city}</button>)}
        </div>
      </div>
    </section>
  );
}

function CurrentWeather({ place, data, units }) {
  const current = data.current;
  const day = current.is_day === 1;
  const kind = condition(current.weather_code, day);
  const isToronto = place.id === initialPlace.id;
  return (
    <section className={`hero hero--${kind.theme}${isToronto ? ' hero--toronto' : ''}`} aria-label="Current weather">
      {isToronto && <img className="hero-photo" src={`${import.meta.env.BASE_URL}toronto-skyline.jpg`} alt="" />}
      <div className="hero-shade" />
      <div className="hero-art" aria-hidden="true"><WeatherIcon code={current.weather_code} day={day} size={150} /></div>
      <div className="hero-content">
        <p className="hero-location"><MapPin size={15} /> {locationLabel(place)}</p>
        <h2>{place.name}</h2>
        <div className="temperature">
          {degrees(current.temperature_2m, units)}
          <div className="hero-condition">
            <WeatherIcon code={current.weather_code} day={day} size={29} />
            <strong>{kind.label}</strong>
          </div>
        </div>
        <div className="hero-figures">
          <span>Feels like <strong>{degrees(current.apparent_temperature, units)}</strong></span>
          <span>High <strong>{degrees(data.daily.temperature_2m_max[0], units)}</strong></span>
          <span>Low <strong>{degrees(data.daily.temperature_2m_min[0], units)}</strong></span>
        </div>
      </div>
      <div className="observation">
        <span>{dateLabel(current.time, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        <span>{clockLabel(current.time)} local</span>
      </div>
    </section>
  );
}

const minutes = (time) => {
  if (!time?.includes('T')) return null;
  const [hour, minute] = time.split('T')[1].split(':').map(Number);
  return hour * 60 + minute;
};

function Daylight({ data }) {
  const sunrise = data.daily.sunrise[0];
  const sunset = data.daily.sunset[0];
  const start = minutes(sunrise);
  const end = minutes(sunset);
  const now = minutes(data.current.time);
  const length = start !== null && end !== null && end > start ? end - start : null;
  const progress = length && now !== null ? Math.min(1, Math.max(0, (now - start) / length)) : null;
  const style = progress === null ? null : {
    left: `${50 - 50 * Math.cos(Math.PI * progress)}%`,
    top: `${100 - 100 * Math.sin(Math.PI * progress)}%`,
  };
  return (
    <section className="panel daylight" aria-label="Daylight">
      <div className="panel-label"><Sunrise size={19} /><h2>Daylight</h2></div>
      <p className="daylight-duration">{length ? `${Math.floor(length / 60)}h ${length % 60}m` : '—'}</p>
      <p className="muted daylight-caption">Between sunrise and sunset</p>
      <div className="sun-track" aria-hidden="true">
        <div className="sun-arc">{style && <div className="sun-position" style={style}><Sun size={15} /></div>}</div>
      </div>
      <div className="sun-times">
        <div><Sunrise size={18} /><span>Sunrise<strong>{clockLabel(sunrise)}</strong></span></div>
        <div><Sunset size={18} /><span>Sunset<strong>{clockLabel(sunset)}</strong></span></div>
      </div>
    </section>
  );
}

function Hourly({ data, units }) {
  const { hourly } = data;
  const first = nearestHour(data) + 1;
  return (
    <section className="panel hourly" aria-label="Hourly forecast">
      <div className="section-title"><h2>Hourly forecast</h2><span>Next 8 hours</span></div>
      <ul className="hour-list">
        {hourly.time.slice(first, first + 8).map((time, index) => {
          const i = first + index;
          return <li key={time}>
            <time dateTime={time}>{clockLabel(time)}</time>
            <WeatherIcon code={hourly.weather_code[i]} day={hourly.is_day[i] === 1} />
            <strong>{degrees(hourly.temperature_2m[i], units)}</strong>
            <span className="hour-rain"><Droplets size={12} aria-hidden="true" />{quantity(hourly.precipitation_probability[i], '%')}</span>
          </li>;
        })}
      </ul>
    </section>
  );
}

function Highlights({ data, units }) {
  const current = data.current;
  const metrics = [
    { Icon: Wind, label: 'Wind', value: speed(current.wind_speed_10m, units), detail: `${direction(current.wind_direction_10m)} • Gusts ${speed(current.wind_gusts_10m, units)}` },
    { Icon: Droplets, label: 'Humidity', value: quantity(current.relative_humidity_2m, '%'), detail: 'Relative humidity' },
    { Icon: Eye, label: 'Visibility', value: distance(data.hourly.visibility[nearestHour(data)], units), detail: 'At the forecast hour' },
    { Icon: Gauge, label: 'Pressure', value: quantity(current.pressure_msl, ' hPa'), detail: `Surface ${quantity(current.surface_pressure, ' hPa')}` },
    { Icon: Cloud, label: 'Cloud cover', value: quantity(current.cloud_cover, '%'), detail: 'Sky covered by clouds' },
    { Icon: CloudRain, label: 'Precipitation', value: quantity(current.precipitation, ' mm'), detail: 'Current interval' },
    { Icon: Sun, label: 'UV index', value: quantity(data.daily.uv_index_max[0]), detail: 'Peak today' },
    { Icon: Thermometer, label: 'Feels like', value: degrees(current.apparent_temperature, units, true), detail: 'Apparent temperature' },
  ];

  return (
    <section className="detail-section" aria-label="Weather highlights">
      <div className="section-title"><h2>Weather highlights</h2><span>Current conditions</span></div>
      <ul className="metric-grid">
        {metrics.map(({ Icon, label, value, detail }) => (
          <li key={label} className="panel metric">
            <span className="metric-label"><Icon size={18} /> {label}</span>
            <strong>{value}</strong><span className="muted">{detail}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Daily({ daily, units }) {
  const low = Math.min(...daily.temperature_2m_min.filter(Number.isFinite));
  const high = Math.max(...daily.temperature_2m_max.filter(Number.isFinite));
  const range = high - low || 1;
  return (
    <section className="panel daily" aria-label="Seven-day forecast">
      <div className="section-title"><h2>7-day forecast</h2><span>Low to high</span></div>
      <ul>
        {daily.time.map((date, index) => {
          const min = daily.temperature_2m_min[index];
          const max = daily.temperature_2m_max[index];
          const style = Number.isFinite(min) && Number.isFinite(max)
            ? { left: `${100 * (min - low) / range}%`, width: `${100 * (max - min) / range}%` }
            : null;
          return <li key={date}>
            <time dateTime={date}>{index === 0 ? 'Today' : dateLabel(date, { weekday: 'short' })}</time>
            <WeatherIcon code={daily.weather_code[index]} />
            <span className="daily-condition">{condition(daily.weather_code[index]).label}</span>
            <span className="day-rain"><Droplets size={14} aria-hidden="true" />{quantity(daily.precipitation_probability_max[index], '%')}</span>
            <span className="daily-low">{degrees(min, units)}</span>
            <span className="range-track" aria-hidden="true">{style && <span style={style} />}</span>
            <strong>{degrees(max, units)}</strong>
          </li>;
        })}
      </ul>
    </section>
  );
}

export function App() {
  const [place, setPlace] = useState(initialPlace);
  const [units, setUnits] = useState('C');
  const [retry, setRetry] = useState(0);
  const { status, result } = useWeather(place, retry);

  return (
    <>
      <TopBar units={units} onUnits={setUnits} />
      <main className="shell">
        <CitySearch onPlace={setPlace} />
        {status === 'loading' && <p className="notice" role="status">Loading weather for {place.name}…</p>}
        {status === 'error' && <div className="notice notice-error" role="alert">
          <span>Weather for {place.name} could not be loaded.{result && ` Last successful forecast: ${result.place.name}.`}</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button>
        </div>}
        {result && (
          <>
            <div className="hero-row">
              <CurrentWeather place={result.place} data={result.data} units={units} />
              <Daylight data={result.data} />
            </div>
            <Hourly data={result.data} units={units} />
            <Highlights data={result.data} units={units} />
            <Daily daily={result.data.daily} units={units} />
            <details className="source-details">
              <summary><Globe2 size={16} /> Location details</summary>
              <p>{result.data.timezone} · {quantity(result.data.latitude)} latitude · {quantity(result.data.longitude)} longitude · Elevation {quantity(result.data.elevation, ' m')}</p>
            </details>
          </>
        )}
        <footer className="footer">
          <span>Skyline Weather</span>
          <span>Weather data from <a href="https://open-meteo.com/">Open-Meteo</a> · Toronto photo by <a href="https://unsplash.com/photos/city-skyline-during-night-time-ThcVmPNlDzA">Derek Sutton</a></span>
        </footer>
      </main>
    </>
  );
}
