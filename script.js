const form = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const statusMessage = document.getElementById("status");
const weatherContent = document.getElementById("weatherContent");

const weatherCodes = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Depositing rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Moderate drizzle", "🌦️"],
  55: ["Dense drizzle", "🌧️"],
  61: ["Slight rain", "🌦️"],
  63: ["Moderate rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Slight snow", "🌨️"],
  73: ["Moderate snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Moderate rain showers", "🌧️"],
  82: ["Violent rain showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with hail", "⛈️"],
  99: ["Thunderstorm with heavy hail", "⛈️"]
};

function weatherInfo(code) {
  return weatherCodes[code] || ["Weather conditions", "🌡️"];
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
  statusMessage.hidden = false;
}

async function getWeather(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geoResponse = await fetch(geoUrl);
  if (!geoResponse.ok) throw new Error("Could not search for that city. Try again.");
  const geoData = await geoResponse.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error("City not found. Check the spelling and try again.");
  }

  const place = geoData.results[0];
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
  const weatherResponse = await fetch(weatherUrl);
  if (!weatherResponse.ok) throw new Error("Weather data is unavailable right now.");
  const data = await weatherResponse.json();

  renderWeather(place, data);
}

function renderWeather(place, data) {
  const current = data.current;
  const [description, icon] = weatherInfo(current.weather_code);
  const country = place.country ? `, ${place.country}` : "";

  document.getElementById("location").textContent = place.name + country;
  document.getElementById("date").textContent =
    new Date(current.time).toLocaleString(undefined, {
      weekday: "long", day: "numeric", month: "long",
      hour: "2-digit", minute: "2-digit"
    });
  document.getElementById("weatherIcon").textContent =
    current.is_day ? icon : (current.weather_code === 0 ? "🌙" : icon);
  document.getElementById("temperature").textContent = Math.round(current.temperature_2m);
  document.getElementById("condition").textContent = description;
  document.getElementById("feelsLike").textContent = Math.round(current.apparent_temperature);
  document.getElementById("humidity").textContent = current.relative_humidity_2m;
  document.getElementById("wind").textContent = Math.round(current.wind_speed_10m);

  const forecast = document.getElementById("forecast");
  forecast.innerHTML = "";
  data.daily.time.forEach((date, index) => {
    const [dayDescription, dayIcon] = weatherInfo(data.daily.weather_code[index]);
    const day = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" });
    const card = document.createElement("article");
    card.className = "forecast-day";

    const dayName = document.createElement("div");
    dayName.className = "day";
    dayName.textContent = day;

    const iconEl = document.createElement("div");
    iconEl.className = "icon";
    iconEl.textContent = dayIcon;
    iconEl.setAttribute("aria-label", dayDescription);

    const high = document.createElement("div");
    high.className = "high";
    high.textContent = `${Math.round(data.daily.temperature_2m_max[index])}°`;

    const low = document.createElement("div");
    low.className = "low";
    low.textContent = `${Math.round(data.daily.temperature_2m_min[index])}° low`;

    card.append(dayName, iconEl, high, low);
    forecast.appendChild(card);
  });

  weatherContent.hidden = false;
  statusMessage.hidden = true;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    showStatus("Please enter a city name.", true);
    return;
  }

  searchBtn.disabled = true;
  searchBtn.textContent = "Loading...";
  weatherContent.hidden = true;
  showStatus("Fetching live weather data...");

  try {
    await getWeather(city);
  } catch (error) {
    showStatus(error.message || "Something went wrong. Please try again.", true);
  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = "Search";
  }
});

form.requestSubmit();
