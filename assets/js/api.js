const form = document.getElementById("weather-form");
const cityInput = document.getElementById("city-input");
const statusText = document.getElementById("status");
const resultSection = document.getElementById("result");
const cityName = document.getElementById("city-name");
const temperature = document.getElementById("temperature");

function setStatus(message, type = "") {
  statusText.textContent = message;
  statusText.className = `status ${type}`.trim();
}

async function getCoordinatesByCity(city) {
  const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`;
  const response = await fetch(geocodingUrl);

  if (!response.ok) {
    throw new Error("Erro ao buscar cidade.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error("Cidade nao encontrada.");
  }

  const place = data.results[0];
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: `${place.name}, ${place.country}`
  };
}

async function getCurrentTemperature(latitude, longitude) {
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m`;
  const response = await fetch(forecastUrl);

  if (!response.ok) {
    throw new Error("Erro ao consultar clima.");
  }

  const data = await response.json();

  if (!data.current || typeof data.current.temperature_2m !== "number") {
    throw new Error("Temperatura indisponivel.");
  }

  return data.current.temperature_2m;
}

async function fetchWeatherByCity(city) {
  setStatus("Buscando dados...");
  resultSection.classList.add("hidden");

  try {
    const place = await getCoordinatesByCity(city);
    const temp = await getCurrentTemperature(place.latitude, place.longitude);

    cityName.textContent = place.name;
    temperature.textContent = Math.round(temp);
    resultSection.classList.remove("hidden");
    setStatus("Dados carregados com sucesso.");
  } catch (error) {
    const message = error.message || "Nao foi possivel buscar o clima.";
    const type = message === "Cidade nao encontrada." ? "status-error" : "";
    setStatus(message, type);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (!city) {
    setStatus("Digite uma cidade valida.", "status-error");
    return;
  }

  fetchWeatherByCity(city);
});
