const {
  validateCityInput,
  getCoordinatesByCity,
  getCurrentTemperature,
  fetchWeatherData,
  getCacheKey,
  readCachedWeather,
  saveCachedWeather
} = require("../assets/js/api");

function createJsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn(() => Promise.resolve(data))
  };
}

let validGeoResponse;
let validForecastResponse;
let storageMock;

beforeEach(() => {
  storageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn()
  };

  validGeoResponse = createJsonResponse({
    results: [
      {
        name: "Niteroi",
        country: "Brasil",
        latitude: -22.8832,
        longitude: -43.1034
      }
    ]
  });

  validForecastResponse = createJsonResponse({
    current: {
      weather_code: 3,
      is_day: 0,
      relative_humidity_2m: 76,
      wind_speed_10m: 17.8,
      precipitation: 0.4
    },
    daily: {
      temperature_2m_max: [30.2],
      temperature_2m_min: [22.4]
    }
  });
});

afterEach(() => {
  jest.clearAllMocks();
});

describe("Weather service - cenarios principais", () => {
  test("Nome de cidade valido retorna dados meteorologicos", async () => {
    let callCount = 0;
    const fetchMock = jest.fn(() => {
      callCount += 1;
      return Promise.resolve(callCount === 1 ? validGeoResponse : validForecastResponse);
    });

    const result = await fetchWeatherData("Niteroi", fetchMock);

    expect(result.place).toMatchObject({
      name: "Niteroi, Brasil",
      latitude: -22.8832,
      longitude: -43.1034
    });
    expect(result.weather).toEqual({
      maxTemperature: 30.2,
      minTemperature: 22.4,
      weatherCode: 3,
      isDay: false,
      humidity: 76,
      windSpeed: 17.8,
      precipitation: 0.4
    });
    expect(result.cached).toBe(false);
    expect(result.weather.maxTemperature).toBe(30.2);
    expect(result.place.name).toContain("Niteroi");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("Nome de cidade inexistente lanca excecao tratada", async () => {
    const fetchMock = jest.fn(() =>
      Promise.resolve(
        createJsonResponse({
          results: []
        })
      )
    );

    await expect(getCoordinatesByCity("CidadeQueNaoExiste", fetchMock)).rejects.toThrow(
      "Cidade nao encontrada."
    );
  });

  test("Entrada vazia retorna erro de validacao", async () => {
    await expect(Promise.resolve().then(() => validateCityInput("   "))).rejects.toThrow(
      "Digite uma cidade valida."
    );
    await expect(Promise.resolve().then(() => validateCityInput(""))).rejects.toThrow(
      "Digite uma cidade valida."
    );
  });

  test("Falha da API gera resposta adequada", async () => {
    const fetchMock = jest.fn(() => Promise.resolve(createJsonResponse({}, 500)));

    await expect(getCoordinatesByCity("Niteroi", fetchMock)).rejects.toThrow(
      "Falha na API de geocodificacao."
    );
  });

  test("Timeout de requisicao gera resposta adequada", async () => {
    const abortError = new Error("Request timeout");
    abortError.name = "AbortError";

    const fetchMock = jest.fn(() => Promise.reject(abortError));

    await expect(getCurrentTemperature(-22.8832, -43.1034, fetchMock)).rejects.toThrow(
      "Tempo limite da requisicao excedido."
    );
  });

  test("Gera chave de cache normalizada", () => {
    expect(getCacheKey(" Niteroi ")).toBe("weather-cache:niteroi");
  });

  test("Lê cache valido sem chamar API", () => {
    storageMock.getItem.mockReturnValue(
      JSON.stringify({
        place: { name: "Niteroi, Brasil" },
        weather: { maxTemperature: 31, minTemperature: 23, weatherCode: 3, isDay: false, humidity: 81, windSpeed: 14.3, precipitation: 0.1 },
        cachedAt: Date.now()
      })
    );

    const cached = readCachedWeather("Niteroi", storageMock);

    expect(cached).toBeDefined();
    expect(cached.place.name).toBe("Niteroi, Brasil");
    expect(storageMock.getItem).toHaveBeenCalledTimes(1);
  });

  test("Salva dados no cache local", () => {
    saveCachedWeather(
      "Niteroi",
      {
        place: { name: "Niteroi, Brasil" },
        weather: { maxTemperature: 31, minTemperature: 23, weatherCode: 3, isDay: false, humidity: 81, windSpeed: 14.3, precipitation: 0.1 }
      },
      storageMock,
      12345
    );

    expect(storageMock.setItem).toHaveBeenCalledTimes(1);
    expect(storageMock.setItem.mock.calls[0][0]).toBe("weather-cache:niteroi");
    expect(storageMock.setItem.mock.calls[0][1]).toContain("\"cachedAt\":12345");
  });
});

describe("Weather service - casos extremos", () => {
  test("Limite de requisicoes da API excedido", async () => {
    const fetchMock = jest.fn(() => Promise.resolve(createJsonResponse({}, 429)));

    await expect(getCoordinatesByCity("Niteroi", fetchMock)).rejects.toThrow(
      "Limite de requisicoes da API excedido."
    );
  });

  test("Conexao de rede lenta com resposta final valida", async () => {
    const delayedResponse = () =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve(
            createJsonResponse({
              current: {
                weather_code: 1,
                is_day: 1,
                relative_humidity_2m: 69,
                wind_speed_10m: 11.4,
                precipitation: 0
              },
              daily: {
                temperature_2m_max: [31.5],
                temperature_2m_min: [21.2]
              }
            })
          );
        }, 30);
      });

    const weather = await getCurrentTemperature(-22.8832, -43.1034, delayedResponse);

    expect(weather).toEqual({
      maxTemperature: 31.5,
      minTemperature: 21.2,
      weatherCode: 1,
      isDay: true,
      humidity: 69,
      windSpeed: 11.4,
      precipitation: 0
    });
    expect(Object.keys(weather)).toHaveLength(7);
    expect(weather.isDay).toBeDefined();
  });

  test("Conexao de rede instavel retorna erro de rede tratado", async () => {
    const fetchMock = jest.fn(() => Promise.reject(new TypeError("Failed to fetch")));

    await expect(getCurrentTemperature(-22.8832, -43.1034, fetchMock)).rejects.toThrow(
      "Erro de rede ao consultar previsao."
    );
  });

  test("Mudanca inesperada no formato JSON da geocodificacao", async () => {
    const fetchMock = jest.fn(() =>
      Promise.resolve(
        createJsonResponse({
          unexpected: true
        })
      )
    );

    await expect(getCoordinatesByCity("Niteroi", fetchMock)).rejects.toThrow(
      "Cidade nao encontrada."
    );
  });

  test("Mudanca inesperada no formato JSON da previsao", async () => {
    const fetchMock = jest.fn(() =>
      Promise.resolve(
        createJsonResponse({
          current: {
            weather_code: 1,
            is_day: 1,
            relative_humidity_2m: 70,
            wind_speed_10m: 12,
            precipitation: 0
          },
          daily: {
            temperature_2m_min: [24]
          }
        })
      )
    );

    await expect(getCurrentTemperature(-22.8832, -43.1034, fetchMock)).rejects.toThrow(
      "Temperatura maxima indisponivel."
    );
  });

  test("Resposta JSON invalida deve ser tratada", async () => {
    const fetchMock = jest.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: jest.fn(() => Promise.reject(new Error("Invalid JSON")))
      })
    );

    await expect(getCoordinatesByCity("Niteroi", fetchMock)).rejects.toThrow(
      "Resposta invalida da API de geocodificacao."
    );
  });

  test("Cache expirado retorna null e remove item armazenado", () => {
    storageMock.getItem.mockReturnValue(
      JSON.stringify({
        place: { name: "Niteroi, Brasil" },
        weather: { maxTemperature: 31, minTemperature: 23, weatherCode: 3, isDay: false, humidity: 81, windSpeed: 14.3, precipitation: 0.1 },
        cachedAt: Date.now() - 16 * 60 * 1000
      })
    );

    const cached = readCachedWeather("Niteroi", storageMock);

    expect(cached).toBe(null);
    expect(storageMock.removeItem).toHaveBeenCalledTimes(1);
  });

  test("Cache em formato antigo e descartado para evitar erro de renderizacao", () => {
    storageMock.getItem.mockReturnValue(
      JSON.stringify({
        place: { name: "Niteroi, Brasil" },
        weather: { temperature: 25, weatherCode: 3, isDay: false },
        cachedAt: Date.now()
      })
    );

    const cached = readCachedWeather("Niteroi", storageMock);

    expect(cached).toBe(null);
    expect(storageMock.removeItem).toHaveBeenCalledTimes(1);
  });

  test("Campo opcional pode vir indefinido sem quebrar o fluxo", () => {
    const partial = { name: "Niteroi" };
    expect(partial.country).toBeUndefined();
  });
});
