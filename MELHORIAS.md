# Bot 2S - Roadmap de Melhorias

> **Como usar este documento**: Em uma nova sessão, diga ao Claude: *"Quero implementar a melhoria [ID] do arquivo MELHORIAS.md"*
>
> Exemplo: *"Quero implementar a melhoria M01 do arquivo MELHORIAS.md"*

---

## Índice de Melhorias

| ID | Nome | Prioridade | Complexidade | Status |
|----|------|------------|--------------|--------|
| M01 | Health Check Endpoint | Alta | Baixa | Pendente |
| M02 | Logging com Winston | Alta | Média | Pendente |
| M03 | Cache para APIs | Média | Média | Pendente |
| M04 | Rate Limiting | Alta | Média | Pendente |
| M05 | Auditoria de Guest | Média | Baixa | Pendente |
| M06 | Fallback Inteligente | Média | Baixa | Pendente |
| M07 | Consulta em Lote (Cisco) | Média | Média | Pendente |
| M08 | Dockerização | Baixa | Média | Pendente |
| M09 | Testes Automatizados | Baixa | Alta | Pendente |
| M10 | Tratamento de Erros Global | Alta | Média | Pendente |
| M11 | Typing Indicator | Baixa | Baixa | Pendente |
| M12 | Exportar Relatório | Baixa | Alta | Pendente |
| M13 | Dashboard Web | Baixa | Alta | Pendente |
| M14 | Alertas EOL Proativos | Média | Alta | Pendente |
| M15 | Integração ServiceNow | Baixa | Alta | Pendente |

---

## M01 - Health Check Endpoint

### Descrição
Criar endpoint `/health` que verifica o status de todas as integrações do bot.

### Benefícios
- Monitoramento de disponibilidade
- Integração com ferramentas de alerta (Zabbix, Prometheus, etc.)
- Diagnóstico rápido de problemas

### Arquivos a modificar
- `bot.js` (adicionar rota)
- Criar `Functions/healthcheck.js`

### Dependências
Nenhuma nova dependência.

### Implementação esperada
```javascript
// Endpoint: GET /health
// Resposta:
{
  "status": "healthy", // ou "degraded" ou "unhealthy"
  "uptime": "2h 30m",
  "timestamp": "2026-02-02T10:30:00Z",
  "services": {
    "webex": { "status": "ok", "latency": "120ms" },
    "cisco_api": { "status": "ok", "latency": "450ms" },
    "cisco_ise": { "status": "error", "message": "Connection refused" },
    "bcb_dolar": { "status": "ok", "latency": "200ms" }
  }
}
```

### Critérios de conclusão
- [ ] Endpoint `/health` funcionando
- [ ] Verifica conexão com Webex
- [ ] Verifica conexão com API Cisco (EOX)
- [ ] Verifica conexão com ISE
- [ ] Verifica conexão com BCB
- [ ] Retorna tempo de resposta de cada serviço

---

## M02 - Logging com Winston

### Descrição
Substituir `console.log/error` por Winston para logging estruturado com rotação de arquivos.

### Benefícios
- Logs em arquivo para análise posterior
- Níveis de log (debug, info, warn, error)
- Rotação automática (não enche o disco)
- Formato JSON para ferramentas de análise

### Arquivos a modificar
- Criar `utils/logger.js`
- `bot.js`
- `Functions/Cisco_2s.js`
- `Functions/guest.js`
- `Functions/dolar.js`
- `features/*.js`

### Dependências
```bash
npm install winston winston-daily-rotate-file
```

### Implementação esperada
```javascript
// utils/logger.js
const winston = require('winston');
require('winston-daily-rotate-file');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.DailyRotateFile({
      filename: 'logs/bot-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d'
    })
  ]
});

module.exports = logger;

// Uso:
// const logger = require('./utils/logger');
// logger.info('Mensagem informativa');
// logger.error('Erro', { error: err.message, stack: err.stack });
```

### Estrutura de logs
```
logs/
├── bot-2026-02-01.log
├── bot-2026-02-02.log
└── ...
```

### Critérios de conclusão
- [ ] Winston configurado
- [ ] Rotação de arquivos funcionando
- [ ] Todos os `console.log` substituídos
- [ ] Logs com timestamp e nível
- [ ] Pasta `logs/` no `.gitignore`

---

## M03 - Cache para APIs

### Descrição
Implementar cache em memória para reduzir chamadas repetidas às APIs externas.

### Benefícios
- Menor latência nas respostas
- Reduz risco de rate limiting
- Menor dependência de disponibilidade das APIs

### Arquivos a modificar
- Criar `utils/cache.js`
- `Functions/dolar.js`
- `Functions/Cisco_2s.js`

### Dependências
```bash
npm install node-cache
```

### Implementação esperada
```javascript
// utils/cache.js
const NodeCache = require('node-cache');

// TTL em segundos
const cache = new NodeCache({
  stdTTL: 300,      // 5 minutos padrão
  checkperiod: 60   // Verificar expiração a cada 60s
});

module.exports = {
  get: (key) => cache.get(key),
  set: (key, value, ttl) => cache.set(key, value, ttl),
  del: (key) => cache.del(key),
  flush: () => cache.flushAll()
};

// Configurações de TTL por tipo:
// - Dólar PTAX: 600 (10 minutos)
// - Cisco EOX: 86400 (24 horas)
// - Cisco SN2Info: 3600 (1 hora)
```

### Critérios de conclusão
- [ ] Cache implementado
- [ ] Dólar com cache de 10 minutos
- [ ] EOX com cache de 24 horas
- [ ] SN2Info com cache de 1 hora
- [ ] Comando para limpar cache (admin)

---

## M04 - Rate Limiting

### Descrição
Limitar quantidade de requisições por usuário para evitar abuso.

### Benefícios
- Previne spam
- Protege APIs externas
- Evita sobrecarga do bot

### Arquivos a modificar
- Criar `utils/rateLimiter.js`
- `features/card_actions.js`
- `features/guest_ise.js`

### Dependências
```bash
npm install rate-limiter-flexible
```

### Implementação esperada
```javascript
// Limites sugeridos:
// - Guest: máximo 5 criações por hora por usuário
// - Cisco: máximo 20 consultas por hora por usuário
// - Dólar: máximo 30 consultas por hora por usuário

// Resposta quando excede:
"Você atingiu o limite de consultas. Aguarde alguns minutos."
```

### Critérios de conclusão
- [ ] Rate limiter implementado
- [ ] Limites por funcionalidade
- [ ] Mensagem amigável ao exceder
- [ ] Log de tentativas bloqueadas

---

## M05 - Auditoria de Guest

### Descrição
Registrar todas as criações de usuário Guest para compliance e auditoria.

### Benefícios
- Rastreabilidade
- Compliance
- Relatórios de uso

### Arquivos a modificar
- Criar `utils/audit.js`
- `Functions/guest.js`
- `features/card_actions.js`

### Dependências
Nenhuma (usa o logger do M02) ou SQLite para persistência.

### Implementação esperada
```javascript
// Estrutura do registro de auditoria:
{
  "timestamp": "2026-02-02T10:30:00Z",
  "action": "guest_create",
  "requestedBy": {
    "id": "webex-user-id",
    "email": "funcionario@2s.com.br",
    "name": "João Silva"
  },
  "guestUser": {
    "email": "visitante@empresa.com",
    "validUntil": "2026-02-03T23:00:00Z"
  },
  "result": "success" // ou "error"
}
```

### Opções de armazenamento
1. **Arquivo JSON** (simples, sem dependência)
2. **SQLite** (consultas, relatórios)
3. **MongoDB** (se já estiver usando)

### Critérios de conclusão
- [ ] Registro de todas as criações de guest
- [ ] Dados do solicitante (quem pediu)
- [ ] Dados do visitante
- [ ] Timestamp
- [ ] Resultado (sucesso/erro)

---

## M06 - Fallback Inteligente

### Descrição
Melhorar resposta quando usuário digita comando não reconhecido.

### Benefícios
- Melhor UX
- Reduz frustração do usuário
- Guia o usuário para comandos válidos

### Arquivos a modificar
- `features/z-fallback.js`

### Dependências
Nenhuma.

### Implementação esperada
```javascript
// Comportamento atual:
"Desculpe, não entendi. Digite: menu"

// Comportamento melhorado:
// 1. Detectar comandos similares (fuzzy matching)
// 2. Sugerir comando mais próximo
// 3. Após 2 falhas consecutivas, mostrar menu automaticamente

// Exemplos:
// Usuário digita "dolat" -> "Você quis dizer 'dolar'?"
// Usuário digita "guest network" -> "Você quis dizer 'guest'?"
// Usuário digita "cisco eol" -> "Você quis dizer 'eox'?"
```

### Critérios de conclusão
- [ ] Detecta comandos similares
- [ ] Sugere correção
- [ ] Mostra menu após 2 falhas
- [ ] Mantém compatibilidade com comandos atuais

---

## M07 - Consulta em Lote (Cisco)

### Descrição
Permitir consulta de múltiplos PNs ou SNs em uma única requisição.

### Benefícios
- Mais eficiente para múltiplos equipamentos
- Menos requisições à API
- Melhor UX para consultas grandes

### Arquivos a modificar
- `Functions/Cisco_2s.js`
- `features/cisco_eox.js`
- `features/card_actions.js`

### Dependências
Nenhuma.

### Limites da API Cisco
- EOX (PN): até 20 por requisição
- SN2Info: até 75 por requisição

### Implementação esperada
```javascript
// Input aceito:
// "C9200L-24P-4G-E, C9300-48P, WS-C2960-24PC-L"

// Ou via textarea no Adaptive Card para lista maior

// Output: Card com resultados consolidados ou tabela
```

### Critérios de conclusão
- [ ] Aceita múltiplos PNs separados por vírgula
- [ ] Aceita múltiplos SNs separados por vírgula
- [ ] Respeita limites da API
- [ ] Card de resultado formatado para múltiplos itens

---

## M08 - Dockerização

### Descrição
Criar Dockerfile e docker-compose para deploy containerizado.

### Benefícios
- Deploy consistente
- Fácil escalabilidade
- Isolamento de ambiente

### Arquivos a criar
- `Dockerfile`
- `docker-compose.yml`
- `.dockerignore`

### Dependências
Docker instalado no servidor.

### Implementação esperada
```dockerfile
# Dockerfile
FROM node:21-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3001
CMD ["node", "bot.js"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  bot:
    build: .
    ports:
      - "3001:3001"
    env_file:
      - .env
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs
```

### Critérios de conclusão
- [ ] Dockerfile funcionando
- [ ] docker-compose.yml configurado
- [ ] .dockerignore criado
- [ ] Documentação de deploy

---

## M09 - Testes Automatizados

### Descrição
Adicionar testes unitários e de integração.

### Benefícios
- Confiança nas alterações
- Detecta regressões
- Documentação viva do código

### Arquivos a criar
- `tests/cisco.test.js`
- `tests/guest.test.js`
- `tests/dolar.test.js`
- `jest.config.js`

### Dependências
```bash
npm install --save-dev jest axios-mock-adapter
```

### Implementação esperada
```javascript
// tests/dolar.test.js
const { dolarDetalhado } = require('../Functions/dolar');

describe('Dólar PTAX', () => {
  it('deve retornar cotação com sucesso', async () => {
    const resultado = await dolarDetalhado();
    expect(resultado.success).toBe(true);
    expect(resultado.compra).toBeDefined();
    expect(resultado.venda).toBeDefined();
  });
});
```

### Critérios de conclusão
- [ ] Jest configurado
- [ ] Testes para Cisco_2s.js
- [ ] Testes para guest.js
- [ ] Testes para dolar.js
- [ ] Script `npm test` funcionando
- [ ] Mocks para APIs externas

---

## M10 - Tratamento de Erros Global

### Descrição
Implementar handler global de erros para evitar crash do bot.

### Benefícios
- Bot não "morre" por erro não tratado
- Logs de erros críticos
- Resposta amigável ao usuário

### Arquivos a modificar
- `bot.js`
- Criar `utils/errorHandler.js`

### Dependências
Nenhuma.

### Implementação esperada
```javascript
// bot.js - adicionar no início
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  // Não faz process.exit() - mantém bot rodando
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
});

// Middleware de erro para Botkit
controller.middleware.receive.use((bot, message, next) => {
  try {
    next();
  } catch (err) {
    logger.error('Erro no processamento', { error: err.message });
    bot.reply(message, 'Ocorreu um erro interno. Tente novamente.');
  }
});
```

### Critérios de conclusão
- [ ] Handler de uncaughtException
- [ ] Handler de unhandledRejection
- [ ] Middleware de erro no Botkit
- [ ] Log de erros críticos
- [ ] Resposta amigável ao usuário

---

## M11 - Typing Indicator

### Descrição
Mostrar indicador de "digitando..." enquanto processa requisições.

### Benefícios
- Feedback visual para o usuário
- Indica que o bot está processando
- Melhor UX

### Arquivos a modificar
- `features/card_actions.js`

### Dependências
Nenhuma (já suportado pelo Webex).

### Implementação esperada
```javascript
// Antes de processar:
await bot.startTyping(message);

// Processar...

// Após processar (automático ao responder):
await bot.reply(message, resultado);
```

### Critérios de conclusão
- [ ] Typing indicator nas consultas Cisco
- [ ] Typing indicator na criação de Guest
- [ ] Typing indicator na cotação do dólar

---

## M12 - Exportar Relatório

### Descrição
Permitir exportar resultados de consultas em PDF ou Excel.

### Benefícios
- Facilita compartilhamento
- Documentação para propostas
- Registro para clientes

### Arquivos a criar
- `Functions/export.js`
- Modificar `features/cisco_eox.js`

### Dependências
```bash
npm install pdfkit exceljs
```

### Implementação esperada
```javascript
// Após consulta EOX, oferecer botão:
// "📄 Exportar PDF" ou "📊 Exportar Excel"

// Gerar arquivo e enviar como anexo no chat
```

### Critérios de conclusão
- [ ] Exportar consulta EOX em PDF
- [ ] Exportar consulta EOX em Excel
- [ ] Enviar arquivo no chat
- [ ] Formatação profissional

---

## M13 - Dashboard Web

### Descrição
Criar painel web com estatísticas de uso do bot.

### Benefícios
- Visibilidade do uso
- Métricas para gestão
- Identificar padrões

### Arquivos a criar
- `dashboard/` (nova pasta)
- `dashboard/index.html`
- `dashboard/api.js`

### Dependências
```bash
npm install express chart.js
```

### Implementação esperada
```
Dashboard mostrando:
- Total de consultas por dia/semana/mês
- Consultas por tipo (Cisco, Guest, Dólar)
- Usuários mais ativos
- Erros recentes
- Gráficos de tendência
```

### Critérios de conclusão
- [ ] Endpoint `/dashboard`
- [ ] Autenticação básica
- [ ] Gráfico de uso por dia
- [ ] Lista de erros recentes
- [ ] Estatísticas por funcionalidade

---

## M14 - Alertas EOL Proativos

### Descrição
Sistema que notifica proativamente quando equipamentos estão próximos do fim de suporte.

### Benefícios
- Planejamento antecipado
- Valor agregado para usuários
- Oportunidade de renovação

### Arquivos a criar
- `services/eolAlerts.js`
- `services/scheduler.js`

### Dependências
```bash
npm install node-cron
```

### Implementação esperada
```javascript
// Cadastrar equipamentos para monitorar
// Verificar diariamente
// Alertar 90, 60, 30 dias antes do EOL

// Mensagem proativa:
"⚠️ Alerta EOL: O equipamento C9200L-24P-4G-E
terá fim de suporte em 30 dias (01/03/2026).
Considere planejar a substituição."
```

### Critérios de conclusão
- [ ] Cadastro de equipamentos para monitorar
- [ ] Job agendado diário
- [ ] Alertas em 90, 60, 30 dias
- [ ] Comando para listar equipamentos monitorados

---

## M15 - Integração ServiceNow

### Descrição
Abrir tickets automaticamente no ServiceNow a partir do bot.

### Benefícios
- Automação de processos
- Rastreabilidade
- Integração com ITSM

### Arquivos a criar
- `Functions/servicenow.js`
- Modificar `features/card_actions.js`

### Dependências
```bash
# Nenhuma - usa API REST do ServiceNow
```

### Configuração necessária
```env
# .env
SERVICENOW_INSTANCE=empresa.service-now.com
SERVICENOW_USER=api_user
SERVICENOW_PASSWORD=api_password
```

### Implementação esperada
```javascript
// Após consulta, oferecer opção:
// "🎫 Abrir Chamado"

// Preenche automaticamente:
// - Tipo: Solicitação de Equipamento
// - Descrição: Dados do EOX consultado
// - Prioridade: Baseada na data de EOL
```

### Critérios de conclusão
- [ ] Conexão com API ServiceNow
- [ ] Criar incident
- [ ] Criar request
- [ ] Anexar dados da consulta
- [ ] Retornar número do ticket

---

## Notas para Implementação

### Ordem sugerida de implementação
1. **M02** (Logging) - Base para todas as outras
2. **M10** (Tratamento de Erros) - Estabilidade
3. **M01** (Health Check) - Monitoramento
4. **M03** (Cache) - Performance
5. **M05** (Auditoria) - Compliance
6. Demais conforme necessidade

### Convenções de código
- Usar `async/await` (não callbacks)
- Funções pequenas e focadas
- Comentários em português
- Nomes de variáveis descritivos

### Variáveis de ambiente necessárias
Ao implementar melhorias, adicionar ao `.env.example`:
```env
# Logging (M02)
LOG_LEVEL=info

# Cache (M03)
CACHE_TTL_DOLAR=600
CACHE_TTL_EOX=86400

# ServiceNow (M15)
SERVICENOW_INSTANCE=
SERVICENOW_USER=
SERVICENOW_PASSWORD=
```

---

*Documento criado em: 02/02/2026*
*Última atualização: 02/02/2026*
