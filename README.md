# Projeto Clima

Aplicacao de previsao do tempo desenvolvida com HTML, CSS e JavaScript puro, consumindo a Open-Meteo para geocodificacao e previsao climatica.

## Descricao

O usuario pesquisa uma cidade e visualiza os dados meteorologicos mais relevantes em uma interface simples, responsiva e com tratamento de erro. A aplicacao inclui cache local com expiracao, tema dinamico e alertas de privacidade e licenciamento.

## Funcionalidades

- Busca por nome de cidade.
- Consulta de latitude e longitude via Open-Meteo Geocoding API.
- Consulta de temperatura maxima e minima, codigo do clima, indicador dia/noite, umidade, velocidade do vento e precipitacao via Open-Meteo Forecast API.
- Descricao legivel do clima em portugues.
- Icones meteorologicos via Weather Icons.
- Tema claro ou escuro dinamico conforme o horario da consulta.
- Cache temporario com validade de 15 minutos para evitar requisicoes repetidas da mesma cidade.
- Tratamento de erro para cidade invalida, falha de API, timeout, limite excedido e JSON invalido.

## Tecnologias

- HTML5
- CSS3
- JavaScript puro
- Jest
- Open-Meteo API
- Weather Icons

## Estrutura do projeto

- [index.html](index.html)
- [assets/css/style.css](assets/css/style.css)
- [assets/js/api.js](assets/js/api.js)
- [tests/api.test.js](tests/api.test.js)
- [tests/e2e/api.e2e.test.js](tests/e2e/api.e2e.test.js)
- [LICENSE](LICENSE)
- [NOTICE.md](NOTICE.md)

## Como executar

Abra o arquivo [index.html](index.html) no navegador ou sirva o projeto com um servidor local.

## Testes

### Testes unitarios

```bash
npm test
```

### Testes E2E

```bash
npm run test:e2e
```

## Privacidade e seguranca

### Alertas exibidos na aplicacao

- O aviso de privacidade informa que a cidade pesquisada e o cache temporario permanecem apenas no navegador.
- O aviso de licenciamento indica que o projeto usa componentes de terceiros e aponta para o arquivo NOTICE.md.

### Auditoria resumida

- O projeto nao usa chaves de API, o que reduz o risco de vazamento de credenciais.
- Os dados gravados em localStorage sao limitados ao cache da consulta meteorologica e expiram em 15 minutos.
- A aplicacao foi reforcada com uma Content Security Policy para restringir origens permitidas para scripts, estilos, conexoes e fontes.
- A comunicacao com APIs externas ocorre via HTTPS.

### Riscos identificados e mitigacoes

- Cache local pode ser lido por qualquer script no mesmo navegador, entao ele armazena apenas dados publicos da consulta.
- Dependencias externas, como a CDN de Weather Icons, representam risco de disponibilidade e manutencao; por isso foram documentadas no NOTICE.md.
- A aplicacao depende de terceiros para geocodificacao e previsao, entao eventuais mudancas de contrato ou indisponibilidade sao tratadas com mensagens de erro.

### Recomendacoes para producao

- Servir a aplicacao somente por HTTPS.
- Manter a CSP ativa e revisa-la sempre que novas origens externas forem adicionadas.
- Evitar armazenar dados pessoais ou sensiveis no navegador.
- Revisar periodicamente as dependencias e os servicos externos consumidos.

## Licenciamento e conformidade

### Licenca do projeto

O codigo deste repositorio esta disponibilizado sob licenca MIT. Consulte o arquivo [LICENSE](LICENSE) para o texto completo em ingles e portugues.

### Dependencias e atribuicoes

- Jest: licenca MIT.
- Weather Icons: projeto de terceiros com atribuicoes especificas para icones, codigo e documentacao.
- Open-Meteo: API publica utilizada para geocodificacao e previsao climatica.

### Avaliacao de compatibilidade

- A licenca MIT de Jest e compativel com uso educacional e comercial.
- O uso da API Open-Meteo nao adiciona uma dependencia de software, mas exige respeito aos termos de uso do servico.
- O uso de Weather Icons requer manutencao da atribuicao documentada no NOTICE.md.

## Branch de trabalho

Esta etapa foi organizada na branch `06_etica_seguranca`.
