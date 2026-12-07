import { useEffect, useState } from 'react'
import './App.css'

const cities = [
  { name: 'Seattle, WA', lat: 47.6062, lon: -122.3321 },
  { name: 'New York, NY', lat: 40.7128, lon: -74.006 },
  { name: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
  { name: 'Miami, FL', lat: 25.7617, lon: -80.1918 },
]

function App() {
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [forecast, setForecast] = useState([])
  const [current, setCurrent] = useState(null)
  const [retryCount, setRetryCount] = useState(0)
  const [currentCity, setCurrentCity] = useState(cities[0])

  useEffect(() => {
    const controller = new AbortController()

    async function loadWeather() {
      setStatus('loading')
      setError('')
      setCurrent(null)
      setForecast([])

      try {
        const pointResponse = await fetch(
          `https://api.weather.gov/points/${currentCity.lat},${currentCity.lon}`,
          {
            signal: controller.signal,
            headers: { Accept: 'application/geo+json' },
          },
        )

        if (!pointResponse.ok) {
          throw new Error('Unable to load the weather location.')
        }

        const pointData = await pointResponse.json()
        const forecastUrl = pointData?.properties?.forecast

        if (!forecastUrl) {
          throw new Error('The forecast endpoint was not available.')
        }

        const forecastResponse = await fetch(forecastUrl, {
          signal: controller.signal,
          headers: { Accept: 'application/geo+json' },
        })

        if (!forecastResponse.ok) {
          throw new Error('Unable to load the forecast data.')
        }

        const forecastData = await forecastResponse.json()
        const periods = forecastData?.properties?.periods ?? []

        if (periods.length === 0) {
          throw new Error('No forecast periods were returned.')
        }

        setCurrent(periods[0])
        setForecast(periods.slice(1, 5))
        setStatus('ready')
      } catch (fetchError) {
        if (fetchError.name === 'AbortError') {
          return
        }

        setError(
          fetchError instanceof Error
            ? fetchError.message
            : 'Something went wrong loading the forecast.',
        )
        setStatus('error')
      }
    }

    loadWeather()
    return () => controller.abort()
  }, [currentCity, retryCount])

  const statusText = {
    loading: 'Loading forecast…',
    ready: 'Updated from the National Weather Service',
    error: 'Forecast unavailable',
  }[status]

  return (
    <main className="dashboard">
      <header className="topbar">
        <div>
          <p className="label">Weather Dashboard</p>
          <h1>{currentCity.name}</h1>
        </div>
        <p className="status" role="status">{statusText}</p>
      </header>

      <nav className="city-picker" aria-label="Choose a city">
        {cities.map((city) => (
          <button
            type="button"
            key={city.name}
            className={city.name === currentCity.name ? 'active' : ''}
            aria-pressed={city.name === currentCity.name}
            onClick={() => setCurrentCity(city)}
          >
            {city.name}
          </button>
        ))}
      </nav>

      <section className="current-card" aria-label="Current forecast">
        {current ? (
          <>
            <div className="current-conditions">
              <p className="weather-label">{current.name} forecast</p>
              <h2>
                {current.temperature}
                <span>{current.temperatureUnit}</span>
              </h2>
              <p className="summary">{current.shortForecast}</p>
            </div>
            <div className="metrics">
              <div>
                <span>Wind</span>
                <strong>{current.windSpeed || 'Calm'}</strong>
              </div>
              <div>
                <span>Direction</span>
                <strong>{current.windDirection || 'N/A'}</strong>
              </div>
              <div>
                <span>Period</span>
                <strong>{current.isDaytime ? 'Day' : 'Night'}</strong>
              </div>
            </div>
          </>
        ) : (
          <div className="current-conditions">
            <p className="weather-label">Current forecast</p>
            <h2>{status === 'loading' ? '…' : '--'}</h2>
            <p className="summary">
              {error || 'Fetching the latest National Weather Service forecast.'}
            </p>
          </div>
        )}
      </section>

      <section className="upcoming-section" aria-labelledby="forecast-heading">
        <div className="section-heading">
          <div>
            <p className="label">Coming up</p>
            <h3 id="forecast-heading">Next forecasts</h3>
          </div>
          <p>Directly from the National Weather Service</p>
        </div>

        {error ? (
          <div className="error-panel">
            <p className="error-message">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
            </button>
          </div>
        ) : forecast.length > 0 ? (
          <div className="forecast-grid">
            {forecast.map((item) => (
              <article className="forecast-card" key={item.number}>
                <span>{item.name}</span>
                <strong>
                  {item.temperature}
                  {item.temperatureUnit}
                </strong>
                <p>{item.shortForecast}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="loading-message">Loading forecast periods…</p>
        )}
      </section>
    </main>
  )
}
export default App