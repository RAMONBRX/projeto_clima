/**
 * @fileoverview Servico de clima baseado na API Open-Meteo, com suporte a busca por cidade,
 * consulta de temperatura atual, descricao do clima, tema dinamico e tratamento de erros.
 */

const hasDocument = typeof document !== "undefined";

const form = hasDocument ? document.getElementById("weather-form") : null;
const cityInput = hasDocument ? document.getElementById("city-input") : null;
const statusText = hasDocument ? document.getElementById("status") : null;
const resultSection = hasDocument ? document.getElementById("result") : null;
const cityName = hasDocument ? document.getElementById("city-name") : null;
const queryDatetime = hasDocument ? document.getElementById("query-datetime") : null;
const weatherDescription = hasDocument ? document.getElementById("weather-description") : null;
const weatherIcon = hasDocument ? document.getElementById("weather-icon") : null;
const maxTemperature = hasDocument ? document.getElementById("max-temperature") : null;
const minTemperature = hasDocument ? document.getElementById("min-temperature") : null;
const humidity = hasDocument ? document.getElementById("humidity") : null;
const windSpeed = hasDocument ? document.getElementById("wind-speed") : null;
const precipitation = hasDocument ? document.getElementById("precipitation") : null;

const CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Retorna uma instancia de storage quando disponivel.
 *
 * @returns {Storage|null} LocalStorage quando a plataforma permitir, ou null.
 */
function getStorage() {
  if (!hasDocument) {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Gera a chave usada para armazenar o cache de uma cidade.
 *
 * @param {string} city - Nome da cidade.
 * @returns {string} Chave de cache normalizada.
 */
function getCacheKey(city) {
  return `weather-cache:${validateCityInput(city).toLowerCase()}`;
}

/**
 * Valida se o payload do cache possui o formato esperado da versao atual.
 *
 * @param {Object} cached - Conteudo parseado do cache.
 * @returns {boolean} Indica se o cache e compativel com o contrato atual.
 */
function isValidCachedPayload(cached) {
  if (!cached || typeof cached !== "object") {
    return false;
  }

  if (!cached.place || typeof cached.place.name !== "string") {
    return false;
  }

  if (!cached.weather || typeof cached.weather !== "object") {
    return false;
  }

  const weather = cached.weather;
  return (
    typeof weather.maxTemperature === "number" &&
    typeof weather.minTemperature === "number" &&
    typeof weather.weatherCode === "number" &&
    typeof weather.isDay === "boolean" &&
    typeof weather.humidity === "number" &&
    typeof weather.windSpeed === "number" &&
    typeof weather.precipitation === "number"
  );
}

/**
 * Lê um cache valido para a cidade informada.
 *
 * @param {string} city - Nome da cidade pesquisada.
 * @param {Storage|null} [storage=getStorage()] - Storage injetavel para testes.
 * @param {number} [now=Date.now()] - Timestamp atual para validar a expiração.
 * @returns {{place:Object, weather:Object, cachedAt:number}|null} Dados em cache ou null.
 */
function readCachedWeather(city, storage = getStorage(), now = Date.now()) {
  if (!storage) {
    return null;
  }

  const key = getCacheKey(city);

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return null;
    }

    const cached = JSON.parse(raw);
    if (!cached || typeof cached.cachedAt !== "number" || !isValidCachedPayload(cached)) {
      storage.removeItem(key);
      return null;
    }

    if (now - cached.cachedAt > CACHE_TTL_MS) {
      storage.removeItem(key);
      return null;
    }

    return cached;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

/**
 * Salva em cache os dados climáticos da cidade.
 *
 * @param {string} city - Nome da cidade.
 * @param {{place:Object, weather:Object}} payload - Resultado a ser salvo.
 * @param {Storage|null} [storage=getStorage()] - Storage injetavel para testes.
 * @param {number} [now=Date.now()] - Timestamp atual do salvamento.
 * @returns {void}
 */
function saveCachedWeather(city, payload, storage = getStorage(), now = Date.now()) {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(
      getCacheKey(city),
      JSON.stringify({
        ...payload,
        cachedAt: now
      })
    );
  } catch {
    // Ignora falhas de storage para nao quebrar o fluxo principal.
  }
}

/**
 * Atualiza a mensagem de status exibida na interface.
 *
 * @param {string} message - Texto que sera exibido ao usuario.
 * @param {string} [type=""] - Classe visual opcional para destacar o status.
 * @returns {void}
 */
function setStatus(message, type = "") {
  if (!statusText) {
    return;
  }

  statusText.textContent = message;
  statusText.className = `status ${type}`.trim();
}

/**
 * Valida a entrada da cidade antes da consulta.
 *
 * @param {string} city - Nome digitado pelo usuario.
 * @returns {string} Nome da cidade normalizado.
 * @throws {Error} Quando a entrada estiver vazia ou invalidada.
 */
function validateCityInput(city) {
  const normalized = (city || "").trim();
  if (!normalized) {
    throw new Error("Digite uma cidade valida.");
  }

  return normalized;
}

/**
 * Converte um codigo meteorologico da Open-Meteo em uma descricao legivel.
 *
 * @param {number} code - Codigo meteorologico retornado pela API.
 * @returns {string} Descricao em portugues.
 */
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

/**
 * Converte um codigo meteorologico em uma classe do Weather Icons.
 *
 * @param {number} code - Codigo meteorologico retornado pela API.
 * @param {boolean} isDay - Indica se a consulta ocorreu durante o dia.
 * @returns {string} Classe CSS do icone correspondente.
 */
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

/**
 * Formata a data e hora atual no padrao pt-BR.
 *
 * @param {Date} [date=new Date()] - Data que sera formatada.
 * @returns {string} Data e hora formatadas.
 */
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

/**
 * Aplica o tema visual da pagina de acordo com o horario informado.
 *
 * @param {boolean} isDay - Indica se a interface deve usar tema claro.
 * @returns {void}
 */
function applyThemeByHour(isDay) {
  if (!hasDocument) {
    return;
  }

  document.body.classList.remove("day-theme", "night-theme");
  document.body.classList.add(isDay ? "day-theme" : "night-theme");
}

/**
 * Traduz falhas de rede ou timeout para mensagens amigaveis ao usuario.
 *
 * @param {Error} error - Erro original capturado.
 * @param {string} fallbackMessage - Mensagem padrao para o caso geral.
 * @returns {string} Mensagem preparada para exibição.
 */
function toNetworkErrorMessage(error, fallbackMessage) {
  if (error && error.name === "AbortError") {
    return "Tempo limite da requisicao excedido.";
  }

  return fallbackMessage;
}

/**
 * Consulta a API de geocodificacao da Open-Meteo e retorna as coordenadas da cidade.
 *
 * @param {string} city - Nome da cidade informado pelo usuario.
 * @param {Function} [httpClient=fetch] - Funcao de requisicao HTTP injetavel para testes.
 * @returns {Promise<{latitude:number, longitude:number, name:string}>} Coordenadas e nome formatado.
 * @throws {Error} Quando a cidade for invalida, nao existir ou a API falhar.
 */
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

/**
 * Consulta a API de previsao da Open-Meteo para obter os dados climáticos atuais.
 *
 * @param {number} latitude - Latitude da localizacao.
 * @param {number} longitude - Longitude da localizacao.
 * @param {Function} [httpClient=fetch] - Funcao de requisicao HTTP injetavel para testes.
 * @returns {Promise<{maxTemperature:number, minTemperature:number, weatherCode:number, isDay:boolean, humidity:number, windSpeed:number, precipitation:number}>} Dados do clima atual.
 * @throws {Error} Quando a API falhar, a resposta for invalida ou a rede estiver indisponivel.
 */
async function getCurrentTemperature(latitude, longitude, httpClient = fetch) {
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=weather_code,is_day,relative_humidity_2m,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min&forecast_days=1`;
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

  if (!data.daily || !Array.isArray(data.daily.temperature_2m_max) || typeof data.daily.temperature_2m_max[0] !== "number") {
    throw new Error("Temperatura maxima indisponivel.");
  }

  if (!data.daily || !Array.isArray(data.daily.temperature_2m_min) || typeof data.daily.temperature_2m_min[0] !== "number") {
    throw new Error("Temperatura minima indisponivel.");
  }

  if (typeof data.current.weather_code !== "number") {
    throw new Error("Descricao do clima indisponivel.");
  }

  if (typeof data.current.relative_humidity_2m !== "number") {
    throw new Error("Umidade indisponivel.");
  }

  if (typeof data.current.wind_speed_10m !== "number") {
    throw new Error("Velocidade do vento indisponivel.");
  }

  if (typeof data.current.precipitation !== "number") {
    throw new Error("Precipitacao indisponivel.");
  }

  return {
    maxTemperature: data.daily.temperature_2m_max[0],
    minTemperature: data.daily.temperature_2m_min[0],
    weatherCode: data.current.weather_code,
    isDay: data.current.is_day === 1,
    humidity: data.current.relative_humidity_2m,
    windSpeed: data.current.wind_speed_10m,
    precipitation: data.current.precipitation
  };
}

/**
 * Executa o fluxo completo da consulta de clima: geocodificacao e previsao atual.
 *
 * @param {string} city - Nome da cidade informado pelo usuario.
 * @param {Function} [httpClient=fetch] - Funcao de requisicao HTTP injetavel para testes.
 * @param {Storage|null} [storage=getStorage()] - Storage injetavel para testes.
 * @param {number} [now=Date.now()] - Timestamp atual usado para validar o cache.
 * @returns {Promise<{place:{latitude:number, longitude:number, name:string}, weather:{temperature:number, weatherCode:number, isDay:boolean}}>} Resultado consolidado da consulta.
 * @throws {Error} Quando qualquer etapa do fluxo falhar.
 */
async function fetchWeatherData(city, httpClient = fetch, storage = getStorage(), now = Date.now()) {
  const cached = readCachedWeather(city, storage, now);
  if (cached) {
    return {
      place: cached.place,
      weather: cached.weather,
      cached: true
    };
  }

  const place = await getCoordinatesByCity(city, httpClient);
  const weather = await getCurrentTemperature(place.latitude, place.longitude, httpClient);
  const result = {
    place,
    weather,
    cached: false
  };

  saveCachedWeather(city, result, storage, now);

  return {
    place,
    weather,
    cached: false
  };
}

/**
 * Atualiza a interface com os dados climáticos de uma cidade.
 *
 * @param {string} city - Nome da cidade pesquisada.
 * @returns {Promise<void>}
 */
async function fetchWeatherByCity(city) {
  setStatus("Buscando dados...");
  if (resultSection) {
    resultSection.classList.add("hidden");
  }

  try {
    const { place, weather, cached } = await fetchWeatherData(city);

    if (cityName) {
      cityName.textContent = place.name;
    }
    if (maxTemperature) {
      maxTemperature.textContent = Math.round(weather.maxTemperature);
    }
    if (minTemperature) {
      minTemperature.textContent = Math.round(weather.minTemperature);
    }
    if (humidity) {
      humidity.textContent = Math.round(weather.humidity);
    }
    if (windSpeed) {
      windSpeed.textContent = Math.round(weather.windSpeed);
    }
    if (precipitation) {
      precipitation.textContent = weather.precipitation.toFixed(1);
    }
    if (weatherDescription) {
      weatherDescription.textContent = codeToDescription(weather.weatherCode);
    }
    if (weatherIcon) {
      weatherIcon.className = `wi ${codeToIconClass(weather.weatherCode, weather.isDay)}`;
    }
    if (queryDatetime) {
      queryDatetime.textContent = `${formatFullDate()}`;
    }
    applyThemeByHour(weather.isDay);

    if (resultSection) {
      resultSection.classList.remove("hidden");
    }
    setStatus(cached ? "Dados carregados do cache." : "Dados carregados com sucesso.");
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
    getStorage,
    getCacheKey,
    readCachedWeather,
    saveCachedWeather,
    isValidCachedPayload,
    toNetworkErrorMessage
  };
}
