const form = document.getElementById("weather-form");
const cityInput = document.getElementById("city-input");
const locationBtn = document.getElementById("location-btn");
const feedback = document.getElementById("feedback");

const currentWeatherSection = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast-section");
const forecastCards = document.getElementById("forecast-cards");

const cityNameEl = document.getElementById("city-name");
const todayDateEl = document.getElementById("today-date");
const currentTempEl = document.getElementById("current-temp");
const currentDescriptionEl = document.getElementById("current-description");
const currentHumidityEl = document.getElementById("current-humidity");
const currentWindEl = document.getElementById("current-wind");
const currentFeelsLikeEl = document.getElementById("current-feels-like");
const currentMaxEl = document.getElementById("current-max");
const currentMinEl = document.getElementById("current-min");

const weatherCodeMap = {
  0: "ceu limpo",
  1: "predominantemente limpo",
  2: "parcialmente nublado",
  3: "nublado",
  45: "nevoeiro",
  48: "nevoeiro gelado",
  51: "garoa leve",
  53: "garoa moderada",
  55: "garoa intensa",
  56: "garoa congelante leve",
  57: "garoa congelante intensa",
  61: "chuva leve",
  63: "chuva moderada",
  65: "chuva forte",
  66: "chuva congelante leve",
  67: "chuva congelante forte",
  71: "neve leve",
  73: "neve moderada",
  75: "neve forte",
  77: "graos de neve",
  80: "pancadas de chuva leves",
  81: "pancadas de chuva moderadas",
  82: "pancadas de chuva fortes",
  85: "pancadas de neve leves",
  86: "pancadas de neve fortes",
  95: "trovoadas",
  96: "trovoadas com granizo leve",
  99: "trovoadas com granizo forte"
};

function setFeedback(message, type = "") {
  feedback.textContent = message;
  feedback.className = `feedback ${type}`.trim();
}

function formatToday(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long"
  }).format(date);
}

function formatShortDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit"
  }).format(date);
}

function codeToDescription(code) {
  return weatherCodeMap[code] || "clima variavel";
}

async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Nao foi possivel buscar esta cidade.");
  }

  const data = await response.json();

  if (!data.results || !data.results.length) {
    throw new Error("Cidade nao encontrada.");
  }

  const place = data.results[0];
  return {
    name: `${place.name}${place.admin1 ? `, ${place.admin1}` : ""} - ${place.country}`,
    latitude: place.latitude,
    longitude: place.longitude
  };
}

async function getWeatherByCoords(latitude, longitude) {
  const url = "https://api.open-meteo.com/v1/forecast";
  const params = new URLSearchParams({
    latitude,
    longitude,
    timezone: "auto",
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "6"
  });

  const response = await fetch(`${url}?${params.toString()}`);

  if (!response.ok) {
    throw new Error("Falha ao consultar a previsao.");
  }

  return response.json();
}

function renderCurrentWeather(placeName, weatherData) {
  const current = weatherData.current;
  const daily = weatherData.daily;

  cityNameEl.textContent = placeName;
  todayDateEl.textContent = formatToday();
  currentTempEl.textContent = Math.round(current.temperature_2m);
  currentDescriptionEl.textContent = codeToDescription(current.weather_code);
  currentHumidityEl.textContent = current.relative_humidity_2m;
  currentWindEl.textContent = Math.round(current.wind_speed_10m);
  currentFeelsLikeEl.textContent = Math.round(current.apparent_temperature);
  currentMaxEl.textContent = Math.round(daily.temperature_2m_max[0]);
  currentMinEl.textContent = Math.round(daily.temperature_2m_min[0]);

  currentWeatherSection.classList.remove("hidden");
}

function renderForecast(weatherData) {
  const daily = weatherData.daily;
  forecastCards.innerHTML = "";

  for (let i = 1; i < daily.time.length; i += 1) {
    const card = document.createElement("article");
    card.className = "forecast-card";
    card.style.animationDelay = `${i * 90}ms`;

    card.innerHTML = `
      <h3>${formatShortDate(daily.time[i])}</h3>
      <p>${codeToDescription(daily.weather_code[i])}</p>
      <p class="temp">${Math.round(daily.temperature_2m_max[i])} C / ${Math.round(daily.temperature_2m_min[i])} C</p>
    `;

    forecastCards.appendChild(card);
  }

  forecastSection.classList.remove("hidden");
}

async function handleSearch(city) {
  setFeedback("Buscando previsao...");

  try {
    const place = await geocodeCity(city);
    const weatherData = await getWeatherByCoords(place.latitude, place.longitude);

    renderCurrentWeather(place.name, weatherData);
    renderForecast(weatherData);

    setFeedback("Previsao carregada com sucesso.", "success");
  } catch (error) {
    setFeedback(error.message || "Erro inesperado.", "error");
    currentWeatherSection.classList.add("hidden");
    forecastSection.classList.add("hidden");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    setFeedback("Digite o nome de uma cidade.", "error");
    return;
  }

  handleSearch(city);
});

locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setFeedback("Geolocalizacao nao disponivel no navegador.", "error");
    return;
  }

  setFeedback("Obtendo sua localizacao...");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const weatherData = await getWeatherByCoords(latitude, longitude);

        renderCurrentWeather("Sua localizacao", weatherData);
        renderForecast(weatherData);

        setFeedback("Previsao da sua localizacao carregada.", "success");
      } catch (error) {
        setFeedback(error.message || "Erro ao buscar previsao.", "error");
      }
    },
    () => {
      setFeedback("Nao foi possivel acessar sua localizacao.", "error");
    }
  );
});

handleSearch("Sao Paulo");
