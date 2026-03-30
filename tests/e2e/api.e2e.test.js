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
        temperature: expect.any(Number),
        weatherCode: expect.any(Number),
        isDay: expect.any(Boolean)
      }
    });
  });

  test("Consulta por coordenadas validas retorna temperatura e codigo do clima", async () => {
    const weather = await getCurrentTemperature(-22.8832, -43.1034);

    expect(weather).toBeDefined();
    expect(Object.keys(weather)).toHaveLength(3);
    expect(typeof weather.temperature).toBe("number");
    expect(typeof weather.weatherCode).toBe("number");
    expect(typeof weather.isDay).toBe("boolean");
  });
});
