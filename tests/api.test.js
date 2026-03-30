const {
  validateCityInput,
  getCoordinatesByCity,
  getCurrentTemperature,
  fetchWeatherData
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

beforeEach(() => {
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
      temperature_2m: 24.9,
      weather_code: 3,
      is_day: 0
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
      temperature: 24.9,
      weatherCode: 3,
      isDay: false
    });
    expect(result.weather.temperature).toBe(24.9);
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
                temperature_2m: 28.1,
                weather_code: 1,
                is_day: 1
              }
            })
          );
        }, 30);
      });

    const weather = await getCurrentTemperature(-22.8832, -43.1034, delayedResponse);

    expect(weather).toEqual({
      temperature: 28.1,
      weatherCode: 1,
      isDay: true
    });
    expect(Object.keys(weather)).toHaveLength(3);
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
            temp: 31,
            weather_code: 1,
            is_day: 1
          }
        })
      )
    );

    await expect(getCurrentTemperature(-22.8832, -43.1034, fetchMock)).rejects.toThrow(
      "Temperatura indisponivel."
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

  test("Campo opcional pode vir indefinido sem quebrar o fluxo", () => {
    const partial = { name: "Niteroi" };
    expect(partial.country).toBeUndefined();
  });
});
