const {
  getCoordinatesByCity,
  getCurrentTemperature,
  fetchWeatherData
} = require("../../assets/js/api");

describe("E2E - Open-Meteo (API real)", () => {
  beforeEach(() => {
    jest.setTimeout(20000);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("Cidade valida retorna latitude/longitude reais", async () => {
    const place = await getCoordinatesByCity("Niteroi");

    expect(place).toBeDefined();
    expect(place.name).toContain("Niter");
    expect(typeof place.latitude).toBe("number");
    expect(typeof place.longitude).toBe("number");
  });

  test("Cidade inexistente retorna erro tratado", async () => {
    await expect(getCoordinatesByCity("CidadeInexistenteXYZ123")).rejects.toThrow(
      "Cidade nao encontrada."
    );
  });

  test("Fluxo completo retorna cidade e dados de clima", async () => {
    const result = await fetchWeatherData("Sao Paulo");

    expect(result).toBeDefined();
    expect(result).toMatchObject({
      place: {
        name: expect.any(String),
        latitude: expect.any(Number),
        longitude: expect.any(Number)
      },
      weather: {
        maxTemperature: expect.any(Number),
        minTemperature: expect.any(Number),
        weatherCode: expect.any(Number),
        isDay: expect.any(Boolean),
        humidity: expect.any(Number),
        windSpeed: expect.any(Number),
        precipitation: expect.any(Number)
      }
    });
  });

  test("Consulta por coordenadas validas retorna maxima/minima e codigo do clima", async () => {
    const weather = await getCurrentTemperature(-22.8832, -43.1034);

    expect(weather).toBeDefined();
    expect(Object.keys(weather)).toHaveLength(7);
    expect(typeof weather.maxTemperature).toBe("number");
    expect(typeof weather.minTemperature).toBe("number");
    expect(typeof weather.weatherCode).toBe("number");
    expect(typeof weather.isDay).toBe("boolean");
    expect(typeof weather.humidity).toBe("number");
    expect(typeof weather.windSpeed).toBe("number");
    expect(typeof weather.precipitation).toBe("number");
  });
});
