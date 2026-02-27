# Bot 2S - Webex Chatbot

> **Roadmap de Melhorias**: Consulte o arquivo `MELHORIAS.md` para ver todas as melhorias planejadas.
> Para implementar uma melhoria, diga: *"Quero implementar a melhoria [ID] do arquivo MELHORIAS.md"*

## Visão Geral

Bot corporativo para Webex Teams da empresa 2S Inovações. Desenvolvido com Botkit + Webex Adapter, utiliza WebSockets para comunicação em tempo real. Possui controle de acesso por domínio de email — apenas usuários `@2s.com.br` podem interagir com o bot.

## Estrutura do Projeto

```
bot2s/
├── bot.js                    # Arquivo principal - inicialização do Botkit
├── .env                      # Variáveis de ambiente (credenciais)
├── package.json              # Dependências do projeto
├── CLAUDE.md                 # Documentação técnica do projeto
├── MELHORIAS.md              # Roadmap de melhorias planejadas
├── start-bot.bat             # Script inicialização (ngrok + bot)
├── start-bot.ps1             # Script PowerShell com opções avançadas
├── start-bot-websocket.bat   # Script inicialização simples (só bot)
├── features/                 # Comandos e handlers do bot
│   ├── help.js               # Menu principal (Adaptive Card)
│   ├── welcome.js            # Mensagem de boas-vindas
│   ├── cisco_eox.js          # Consulta EOX Cisco (PN/SN)
│   ├── dolar.js              # Cotação do dólar PTAX
│   ├── guest_ise.js          # Credenciais rede Guest
│   ├── card_actions.js       # Handler de cliques nos Adaptive Cards
│   └── z-fallback.js         # Resposta padrão para comandos não reconhecidos
├── Functions/                # Funções de integração com APIs externas
│   ├── auth.js               # Autorização por domínio de email
│   ├── Cisco_2s.js           # API Cisco EOX e SN2Info (com logs de debug)
│   ├── dolar.js              # API Banco Central (PTAX)
│   └── guest.js              # API Cisco ISE (Guest Users)
└── www/                      # Arquivos estáticos (imagens)
```

## Funcionalidades

| Comando | Descrição | API Utilizada |
|---------|-----------|---------------|
| `1` ou `eox` | Consulta End-of-Life/Support por PN ou SN | Cisco EOX API |
| `2` ou `guest` | Credenciais da rede Wi-Fi Guest | Cisco ISE ERS API |
| `3` ou `dolar` | Cotação atual do dólar PTAX | Banco Central OLINDA |
| `menu` / `help` | Exibe menu principal | - |

## Configuração

### Variáveis de Ambiente (.env)

```env
# Token do Bot Webex
WEBEX_ACCESS_TOKEN=seu_token_aqui

# URL pública (ngrok para desenvolvimento)
PUBLIC_URL=https://seu-tunnel.ngrok-free.app

# WebSockets (True para dev local)
WEBSOCKET_EVENTS=True

# Porta local
PORT=3001

# Cisco API
CISCO_CLIENT_ID=seu_client_id
CISCO_CLIENT_SECRET=seu_client_secret

# Cisco ISE
ISE_URL=https://seu-ise-server:9060
ISE_USERNAME=usuario_api
ISE_PASSWORD=senha_api
ISE_PORTAL_ID=portal_id_guest

# Controle de acesso por domínio (separar múltiplos por vírgula)
ALLOWED_DOMAINS=2s.com.br
```

### Obter Credenciais

- **Webex Bot Token**: https://developer.webex.com/my-apps
- **Cisco API**: https://apiconsole.cisco.com/
- **ISE**: Configurar ERS API no Cisco ISE

## Executar o Projeto

### Opção 1: Scripts Automatizados (Recomendado)

```powershell
# Modo completo (ngrok + bot) - duplo clique ou:
.\start-bot.bat

# Modo WebSocket simples (sem ngrok) - para desenvolvimento local:
.\start-bot-websocket.bat

# PowerShell com opções avançadas:
.\start-bot.ps1              # Modo completo
.\start-bot.ps1 -SkipNgrok   # Sem ngrok
.\start-bot.ps1 -Port 8080   # Porta customizada
```

O script `start-bot.bat` automatiza:
1. Verifica dependências (Node.js, node_modules)
2. Encerra instâncias anteriores do ngrok automaticamente
3. Verifica se a porta está ocupada — se sim, exibe o processo/PID e **pede confirmação** antes de encerrá-lo (nunca mata processos sem consentimento)
4. Inicia ngrok e captura URL pública
5. Atualiza `PUBLIC_URL` no `.env` automaticamente
6. Inicia o bot

### Opção 2: Manual

```bash
# Instalar dependências
npm install

# Iniciar ngrok (terminal separado)
npx ngrok http 3001

# Atualizar PUBLIC_URL no .env com URL do ngrok

# Iniciar o bot
npm start
```

## Adaptive Cards

O bot utiliza Adaptive Cards para interface visual rica:

- **Menu Principal**: Card com opções clicáveis
- **Cotação Dólar**: Card com valores de compra/venda
- **Welcome**: Card de boas-vindas ao adicionar bot

Os cards suportam:
- Botões de ação (Action.Submit)
- Clique em linhas (selectAction)
- Fallback de texto para clientes sem suporte

## Arquitetura

```
Usuário Webex
     │
     ▼
Webex Cloud ──WebSocket──► bot.js (Botkit)
                              │
                              ├── Functions/auth.js (verificação de domínio)
                              │        │
                              │   ⛔ Domínio não autorizado → bloqueia
                              │   ✅ Domínio @2s.com.br → permite
                              │        │
                              ├── features/*.js (handlers)
                              │
                              └── Functions/*.js (APIs)
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
              Cisco EOX API    Banco Central     Cisco ISE
```

## APIs Cisco - Referência

### URLs das APIs (Documentação Oficial)

| API | URL Base | Documentação |
|-----|----------|--------------|
| Token OAuth | `https://id.cisco.com/oauth2/default/v1/token` | - |
| EOX (End-of-Life) | `https://apix.cisco.com/supporttools/eox/rest/5/` | [Cisco EOX API](https://developer.cisco.com/docs/support-apis/eox/) |
| SN2Info (Cobertura) | `https://apix.cisco.com/sn2info/v2/` | [Cisco SN2Info API](https://developer.cisco.com/docs/support-apis/sn2info/) |

### Endpoints Utilizados

```
# Consulta por Part Number (EOX)
GET https://apix.cisco.com/supporttools/eox/rest/5/EOXByProductID/1/{productID}

# Consulta por Serial Number (SN2Info)
GET https://apix.cisco.com/sn2info/v2/coverage/status/serial_numbers/{serialNumber}
```

### Logs de Depuração

O arquivo `Functions/Cisco_2s.js` possui logs detalhados para troubleshooting:

```
# Sucesso
✅ Token Cisco gerado com sucesso. Expira em: 3600 segundos
🔄 Usando token Cisco do cache (válido por mais X minutos)
🔍 Consultando EOX para PN: C9200L-24P-4G-E
✅ Resposta EOX recebida. Status: 200

# Erro (mostra detalhes completos)
========== ERRO CONSULTA EOX (PN) ==========
URL: https://apix.cisco.com/supporttools/eox/rest/5/EOXByProductID/1/...
Status: 401
Status Text: Unauthorized
Headers: { ... }
Data: { ... }
=============================================
```

### Erros Comuns

| Status | Causa | Solução |
|--------|-------|---------|
| 401 | Token inválido/expirado | Verificar credenciais no .env |
| 403 | Sem permissão na API | Habilitar API no [Cisco API Console](https://apiconsole.cisco.com) |
| 404 | PN/SN não encontrado | Verificar se o código está correto |
| 500/502/503 | Servidor Cisco indisponível | Aguardar e tentar novamente |

## API Cisco ISE (Guest) - Referência

### Configuração

```env
# Cisco ISE - ERS API
ISE_URL=https://ise2s01.2s.com.br:9060
ISE_USERNAME=ise-api-sponsor
ISE_PASSWORD=sua_senha
ISE_PORTAL_ID=b2fea183-da44-4cdb-923c-3abc1b854ff0
```

### Endpoints Utilizados

```
# Listar/Verificar usuário guest
GET {ISE_URL}/ers/config/guestuser/name/{username}

# Criar usuário guest
POST {ISE_URL}/ers/config/guestuser

# Atualizar usuário guest
PUT {ISE_URL}/ers/config/guestuser/name/{username}
```

### Fluxo de Criação de Usuário Guest

1. Usuário preenche o formulário com e-mail do visitante
2. Bot verifica se usuário já existe no ISE
3. Se existe: atualiza validade para +24h
4. Se não existe: cria novo usuário
5. ISE gera senha automaticamente
6. Bot retorna credenciais (usuário + senha)

### Logs de Depuração

```
========================================
🌐 Iniciando criação de usuário Guest
👤 Email: visitante@empresa.com
🔗 ISE URL: https://ise2s01.2s.com.br:9060
========================================
🔍 Verificando se usuário existe: visitante@empresa.com
ℹ️ Usuário não existe, será criado: visitante@empresa.com
🆕 Criando novo usuário guest: visitante@empresa.com
📅 Validade: 2/2/2026 10:30 até 2/3/2026 23:00
✅ Usuário criado com sucesso: visitante@empresa.com
🔑 Obtendo senha do usuário: visitante@empresa.com
✅ Senha obtida com sucesso
✅ Processo concluído - Novo usuário criado
```

### Pré-requisitos ISE

1. **ERS API habilitada** no ISE (Administration > System > Settings > ERS Settings)
2. **Usuário sponsor** com permissões para criar guests via API
3. **Guest Type** "Convidado_API" configurado no portal
4. **Conexão VPN** para acessar o ISE (rede interna)

## Segurança - Controle de Acesso por Domínio

O bot restringe o acesso apenas a usuários de domínios autorizados (padrão: `@2s.com.br`).

### Como funciona

1. O adapter Webex fornece o email do remetente em `message.from.name`
2. O módulo `Functions/auth.js` extrai o domínio do email e compara com a lista `ALLOWED_DOMAINS`
3. Cada handler em `features/` chama `verificarDominio(message)` antes de processar
4. Usuários não autorizados recebem uma mensagem de bloqueio

### Configuração

```env
# Domínio único
ALLOWED_DOMAINS=2s.com.br

# Múltiplos domínios (separados por vírgula)
ALLOWED_DOMAINS=2s.com.br,parceiro.com.br
```

Se `ALLOWED_DOMAINS` não estiver definido, o padrão é `2s.com.br`.

### Handlers protegidos

| Handler | Eventos |
|---------|---------|
| `help.js` | Mensagens de texto (menu, oi, help...) |
| `cisco_eox.js` | Comandos "1", "eox", "cisco" |
| `guest_ise.js` | Comandos "2", "guest" |
| `dolar.js` | Comandos "3", "dolar" |
| `card_actions.js` | Cliques em Adaptive Cards |
| `z-fallback.js` | Mensagens não reconhecidas |

**Exceção:** `welcome.js` não aplica filtro — apenas envia saudação quando o bot é adicionado a um espaço (o evento de membership não fornece email do remetente).

### Logs de Segurança

```
⛔ Acesso negado para: usuario@externo.com (domínio: externo.com)
⛔ Domínio não identificado - email não disponível na mensagem
```

## Notas Importantes

1. **WebSockets vs Webhooks**: Em desenvolvimento local, usar `WEBSOCKET_EVENTS=True` para evitar necessidade de URL pública fixa.

2. **ngrok**: A URL do ngrok muda a cada reinício (versão gratuita). Use `start-bot.bat` para atualizar automaticamente.

3. **ISE**: A funcionalidade de Guest só funciona quando conectado na rede da empresa ou via VPN.

4. **Storage**: O bot usa memória volátil por padrão. Dados de conversação são perdidos ao reiniciar. Para persistência, configurar Redis ou MongoDB.

5. **Credenciais**: Todas as credenciais sensíveis estão no .env e NÃO devem ser commitadas.

6. **Porta**: O bot usa a porta `3001` (definida via `PORT` no `.env`) para evitar conflito com outras aplicações que costumam usar a porta `3000` por padrão. Para usar outra porta: `.\start-bot.ps1 -Port XXXX`.

## Comandos Úteis

```powershell
# Iniciar bot (recomendado)
.\start-bot.bat              # Com ngrok
.\start-bot-websocket.bat    # Sem ngrok (WebSocket)

# Ver logs em tempo real
node bot.js

# Verificar status do ngrok
curl http://127.0.0.1:4040/api/tunnels

# Testar conexão com API Cisco (via Node)
node -e "require('./Functions/Cisco_2s').testarConexao().then(console.log)"

# Testar API do dólar
curl "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaDia(moeda=@moeda,dataCotacao=@dataCotacao)?@moeda='USD'&@dataCotacao='02-02-2026'&$format=json"
```

## Tecnologias

- **Runtime**: Node.js 21+
- **Framework**: Botkit 4.x
- **Adapter**: botbuilder-adapter-webex
- **HTTP Client**: Axios
- **Variáveis de Ambiente**: dotenv
- **Data/Hora**: date-fns

## Próximos Passos (Sugestões)

- [ ] Adicionar persistência com Redis/MongoDB
- [ ] Implementar logs estruturados (Winston)
- [ ] Criar testes automatizados
- [ ] Dockerizar a aplicação
- [ ] Configurar CI/CD
- [ ] Adicionar monitoramento (health checks)
- [ ] Implementar cache para APIs externas
- [x] Controle de acesso por domínio de email (`Functions/auth.js`)
