# Projeto Clima

Aplicacao de previsao do tempo desenvolvida com HTML, CSS e JavaScript puro, usando a Open-Meteo para geocodificacao e previsao climatica.

## Objetivo

Permitir que o usuario pesquise uma cidade, consulte os dados climáticos e visualize:

- nome da cidade
- temperatura maxima e minima em Celsius
- descricao do clima
- data e hora completa da consulta
- icone visual do clima
- tema dinamico de acordo com o horario
- cache temporario de consultas meteorologicas
- variaveis meteorologicas adicionais (umidade, vento e precipitacao)

## Estrutura do projeto

- [index.html](index.html)
- [assets/css/style.css](assets/css/style.css)
- [assets/js/api.js](assets/js/api.js)
- [tests/api.test.js](tests/api.test.js)
- [tests/e2e/api.e2e.test.js](tests/e2e/api.e2e.test.js)
- [docs](docs)

## Funcionalidades implementadas

- Busca por nome de cidade
- Consulta da latitude e longitude via Open-Meteo Geocoding API
- Consulta de temperatura maxima/minima, codigo do clima e indicador dia/noite via Open-Meteo Forecast API
- Descricao legivel do clima em portugues
- Icones meteorologicos via Weather Icons
- Tema claro/escuro dinamico conforme o horario da consulta
- Cache temporario com validade de 15 minutos para evitar requisicoes repetidas da mesma cidade
- Exibicao de umidade relativa do ar, velocidade do vento e precipitacao atual
- Tratamento de erro para cidade invalida, falha da API, timeout, limite excedido e JSON invalido

## Testes

### Testes unitarios

Executar com:

```bash
npm test
```

### Testes E2E

Executar com:

```bash
npm run test:e2e
```

## Principais APIs utilizadas

- Open-Meteo Geocoding API
- Open-Meteo Forecast API

Nao e necessario usar chave de API.

## Como executar o projeto

Abra o arquivo [index.html](index.html) no navegador ou sirva os arquivos estaticos com um servidor local.

## Branch de trabalho

Esta etapa foi organizada na branch `05_nova_feature`.
