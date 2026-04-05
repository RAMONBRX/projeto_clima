# NOTICE

This project includes third-party services and assets used for educational and functional purposes.

## Third-party components

- Open-Meteo Geocoding API and Forecast API
  - Used to resolve city coordinates and retrieve weather data.
  - The project does not embed API credentials.
  - Refer to the Open-Meteo service terms and documentation for usage conditions.

- Weather Icons
  - Loaded from the cdnjs distribution in the application HTML.
  - Attribution is retained through the project documentation and user interface.
  - Upstream repository: https://github.com/erikflowers/weather-icons
  - Licensing summary from upstream: SIL OFL 1.1 for fonts, MIT for code, CC BY 3.0 for documentation.

- Jest
  - Used as a development dependency for automated tests.
  - Licensed under MIT.
  - Upstream repository: https://github.com/jestjs/jest

## Data handling

- The application stores only temporary weather cache data in browser localStorage.
- Cached entries expire after 15 minutes.
- No passwords, tokens or other sensitive personal data are collected or stored by the application.

## Project license

The project source code is distributed under the MIT License. See the LICENSE file for the full text in English and Portuguese.