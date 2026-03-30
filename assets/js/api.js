const hasDocument = typeof document !== "undefined";

const form = hasDocument ? document.getElementById("weather-form") : null;
const cityInput = hasDocument ? document.getElementById("city-input") : null;
const statusText = hasDocument ? document.getElementById("status") : null;
const resultSection = hasDocument ? document.getElementById("result") : null;
const cityName = hasDocument ? document.getElementById("city-name") : null;
const queryDatetime = hasDocument ? document.getElementById("query-datetime") : null;
const weatherDescription = hasDocument ? document.getElementById("weather-description") : null;
const weatherIcon = hasDocument ? document.getElementById("weather-icon") : null;
const temperature = hasDocument ? document.getElementById("temperature") : null;

function setStatus(message, type = "") {
  if (!statusText) {
    return;
  }

  statusText.textContent = message;
  statusText.className = `status ${type}`.trim();
}

function validateCityInput(city) {
  const normalized = (city || "").trim();
  if (!normalized) {
    throw new Error("Digite uma cidade valida.");
  }

  return normalized;
}

function codeToDescription(code) {
  const map = {
    0: "Ceu limpo",
    1: "Predominantemente limpo",
    2: "Parcialmente nublado",
    3: "Nublado",
    45: "Nevoeiro",
    48: "Nevoeiro gelado",
    51: "Garoa leve",
    53: "Garoa moderada",
    55: "Garoa intensa",
    56: "Garoa congelante",
    57: "Garoa congelante intensa",
    61: "Chuva leve",
    63: "Chuva moderada",
    65: "Chuva forte",
    66: "Chuva congelante",
    67: "Chuva congelante forte",
    71: "Neve leve",
    73: "Neve moderada",
    75: "Neve forte",
    77: "Graos de neve",
    80: "Pancadas de chuva leves",
    81: "Pancadas de chuva moderadas",
    82: "Pancadas de chuva fortes",
    85: "Pancadas de neve leves",
    86: "Pancadas de neve fortes",
    95: "Trovoadas",
    96: "Trovoadas com granizo leve",
    99: "Trovoadas com granizo forte"
  };

  return map[code] || "Clima variavel";
}

function codeToIconClass(code, isDay) {
  if (code === 0) {
    return isDay ? "wi-day-sunny" : "wi-night-clear";
  }

  if (code === 1 || code === 2 || code === 3) {
    return isDay ? "wi-day-cloudy" : "wi-night-alt-cloudy";
  }

  if (code === 45 || code === 48) {
    return "wi-fog";
  }

  if ([51, 53, 55, 56, 57].includes(code)) {
    return "wi-sprinkle";
  }

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "wi-rain";
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return "wi-snow";
  }

  if ([95, 96, 99].includes(code)) {
    return "wi-thunderstorm";
  }

  return "wi-cloudy";
}

function formatFullDate(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(date);
}

function applyThemeByHour(isDay) {
  if (!hasDocument) {
    return;
  }

  document.body.classList.remove("day-theme", "night-theme");
  document.body.classList.add(isDay ? "day-theme" : "night-theme");
}

function toNetworkErrorMessage(error, fallbackMessage) {
  if (error && error.name === "AbortError") {
    return "Tempo limite da requisicao excedido.";
  }

  return fallbackMessage;
}

async function getCoordinatesByCity(city, httpClient = fetch) {
  const normalizedCity = validateCityInput(city);
  const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalizedCity)}&count=1&language=pt&format=json`;
  let response;

  try {
    response = await httpClient(geocodingUrl);
  } catch (error) {
    throw new Error(toNetworkErrorMessage(error, "Erro de rede ao consultar geocodificacao."));
  }

  if (response.status === 429) {
    throw new Error("Limite de requisicoes da API excedido.");
  }

  if (!response.ok) {
    throw new Error("Falha na API de geocodificacao.");
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Resposta invalida da API de geocodificacao.");
  }

  if (!data.results || data.results.length === 0) {
    throw new Error("Cidade nao encontrada.");
  }

  const place = data.results[0];

  if (typeof place.latitude !== "number" || typeof place.longitude !== "number") {
    throw new Error("Resposta invalida da API de geocodificacao.");
  }

  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: `${place.name}, ${place.country}`
  };
}

async function getCurrentTemperature(latitude, longitude, httpClient = fetch) {
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day`;
  let response;

  try {
    response = await httpClient(forecastUrl);
  } catch (error) {
    throw new Error(toNetworkErrorMessage(error, "Erro de rede ao consultar previsao."));
  }

  if (response.status === 429) {
    throw new Error("Limite de requisicoes da API excedido.");
  }

  if (!response.ok) {
    throw new Error("Falha na API de previsao do tempo.");
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Resposta invalida da API de previsao.");
  }

  if (!data.current || typeof data.current.temperature_2m !== "number") {
    throw new Error("Temperatura indisponivel.");
  }

  if (typeof data.current.weather_code !== "number") {
    throw new Error("Descricao do clima indisponivel.");
  }

  return {
    temperature: data.current.temperature_2m,
    weatherCode: data.current.weather_code,
    isDay: data.current.is_day === 1
  };
}

async function fetchWeatherData(city, httpClient = fetch) {
  const place = await getCoordinatesByCity(city, httpClient);
  const weather = await getCurrentTemperature(place.latitude, place.longitude, httpClient);

  return {
    place,
    weather
  };
}

async function fetchWeatherByCity(city) {
  setStatus("Buscando dados...");
  if (resultSection) {
    resultSection.classList.add("hidden");
  }

  try {
    const { place, weather } = await fetchWeatherData(city);

    if (cityName) {
      cityName.textContent = place.name;
    }
    if (temperature) {
      temperature.textContent = Math.round(weather.temperature);
    }
    if (weatherDescription) {
      weatherDescription.textContent = codeToDescription(weather.weatherCode);
    }
    if (weatherIcon) {
      weatherIcon.className = `wi ${codeToIconClass(weather.weatherCode, weather.isDay)}`;
    }
    if (queryDatetime) {
      queryDatetime.textContent = `Consulta realizada em ${formatFullDate()}`;
    }
    applyThemeByHour(weather.isDay);

    if (resultSection) {
      resultSection.classList.remove("hidden");
    }
    setStatus("Dados carregados com sucesso.");
  } catch (error) {
    const message = error.message || "Nao foi possivel buscar o clima.";
    const type = (message === "Cidade nao encontrada." || message === "Digite uma cidade valida.") ? "status-error" : "";
    setStatus(message, type);
  }
}

if (form && cityInput) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    fetchWeatherByCity(cityInput.value);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    validateCityInput,
    codeToDescription,
    codeToIconClass,
    formatFullDate,
    getCoordinatesByCity,
    getCurrentTemperature,
    fetchWeatherData,
    toNetworkErrorMessage
  };
}
