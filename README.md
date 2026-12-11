# Conversor de Moeda

Aplicação web para conversão de moedas em tempo real, com histórico de conversões e gráficos de variação cambial.

## Funcionalidades

- Conversão entre 30+ moedas com cotações em tempo real
- Histórico de conversões com busca e exportação CSV
- Gráfico de variação cambial (7 dias, 30 dias, 90 dias)
- Nomes das moedas em português brasileiro
- Tema escuro e claro
- Rate limiting para proteção da API
- Cache de moedas com TTL de 1 hora

## Tecnologias

- **Backend:** Python / Flask
- **Banco de dados:** SQLite
- **Frontend:** HTML, CSS, JavaScript
- **API de câmbio:** [Frankfurter API](https://frankfurter.dev)
- **Gráficos:** Chart.js

## Como executar

1. Clone o repositório:
```bash
git clone https://github.com/kayoxshenderson-droid/Conversor-de-Moeda.git
cd Conversor-de-Moeda
```

2. Instale as dependências:
```bash
pip install -r requirements.txt
```

3. Execute a aplicação:
```bash
python app.py
```

4. Acesse no navegador: `http://127.0.0.1:5000`

Para ativar o modo debug, defina a variável de ambiente:
```bash
FLASK_DEBUG=1 python app.py
```

## Estrutura do projeto

```
├── app.py                 # Aplicação Flask (rotas e rate limiting)
├── config.py              # Configurações
├── currency_api.py        # Comunicação com a Frankfurter API
├── database.py            # Operações SQLite
├── requirements.txt       # Dependências Python
├── services/
│   └── converter.py       # Lógica de conversão e validação
├── static/
│   ├── css/style.css      # Estilos (tema escuro e claro)
│   └── js/script.js       # Lógica do frontend
└── templates/
    └── index.html         # Página principal
```

## Licenca

Este projeto foi desenvolvido para fins educacionais.
