//
// Handler para ações dos Adaptive Cards
//
const { dolarDetalhado } = require('../Functions/dolar');
const { consultar_pn, consultar_sn } = require('../Functions/Cisco_2s');
const { guest_main } = require('../Functions/guest');
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');
const ciscoCards = require('./cisco_eox');
const guestCards = require('./guest_ise');

module.exports = function (controller) {

    controller.on('attachmentActions', async (bot, message) => {
        const action = message.value?.action;

        console.log('DEBUG card_actions - personEmail:', message.personEmail);
        console.log('DEBUG card_actions - from:', message.from);
        console.log('DEBUG card_actions - actor:', message.actor);

        if (!action) return;
        if (!(await verificarDominio(message))) { await enviarMensagemBloqueio(bot, message); return; }

        console.log('DEBUG action recebida:', action);
        console.log('DEBUG roomId - channel:', message.channel, '| roomId:', message.roomId);

        try {
            switch (action) {
                case 'menu':
                case 'help':
                    await sendMenuCard(bot, message);
                    break;

                case '1':
                case 'cisco':
                case 'cisco_menu':
                    await sendCiscoMenuCard(bot, message);
                    break;

                case 'cisco_pn_input':
                    await bot.say({
                        roomId: message.channel || message.roomId,
                        text: "Digite o Part Number para consultar",
                        attachments: [{
                            contentType: "application/vnd.microsoft.card.adaptive",
                            content: ciscoCards.criarCardInputPN()
                        }]
                    });
                    break;

                case 'cisco_sn_input':
                    await bot.say({
                        roomId: message.channel || message.roomId,
                        text: "Digite o Serial Number para consultar",
                        attachments: [{
                            contentType: "application/vnd.microsoft.card.adaptive",
                            content: ciscoCards.criarCardInputSN()
                        }]
                    });
                    break;

                case 'consultar_pn':
                    const pnInput = message.value?.pn_input;
                    if (!pnInput || pnInput.trim() === '') {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: "Por favor, digite um Part Number válido.",
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardInputPN()
                            }]
                        });
                        return;
                    }

                    await bot.say({ roomId: message.channel || message.roomId, text: `🔄 Consultando Part Number: ${pnInput}...` });

                    const resultadoPN = await consultar_pn(pnInput);

                    if (resultadoPN.success) {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: resultadoPN.message,
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardResultadoPN(pnInput, resultadoPN.message)
                            }]
                        });
                    } else {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: resultadoPN.message,
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardErro("Part Number", resultadoPN.message)
                            }]
                        });
                    }
                    break;

                case 'consultar_sn':
                    const snInput = message.value?.sn_input;
                    if (!snInput || snInput.trim() === '') {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: "Por favor, digite um Serial Number válido.",
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardInputSN()
                            }]
                        });
                        return;
                    }

                    await bot.say({ roomId: message.channel || message.roomId, text: `🔄 Consultando Serial Number: ${snInput}...` });

                    const resultadoSN = await consultar_sn(snInput);

                    if (resultadoSN.success) {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: resultadoSN.message,
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardResultadoSN(snInput, resultadoSN.message)
                            }]
                        });
                    } else {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: resultadoSN.message,
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: ciscoCards.criarCardErro("Serial Number", resultadoSN.message)
                            }]
                        });
                    }
                    break;

                case '2':
                case 'guest':
                    await guestCards.enviarMenuGuest(bot, message);
                    break;

                case 'criar_guest':
                    const guestEmail = message.value?.guest_email;
                    const guestNome = message.value?.guest_nome || '';

                    if (!guestEmail || guestEmail.trim() === '') {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: "Por favor, informe o e-mail do visitante.",
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: guestCards.criarCardErroGuest("O campo e-mail é obrigatório para criar o acesso.")
                            }]
                        });
                        return;
                    }

                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(guestEmail.trim())) {
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: "E-mail inválido.",
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: guestCards.criarCardErroGuest("Por favor, informe um e-mail válido.\n\nExemplo: visitante@empresa.com")
                            }]
                        });
                        return;
                    }

                    await bot.say({ roomId: message.channel || message.roomId, text: `🔄 Criando acesso para: ${guestEmail}...` });

                    try {
                        const resultadoGuest = await guest_main(guestEmail.trim());

                        const senhaMatch = resultadoGuest.match(/Senha:\s*(\S+)/);
                        const senha = senhaMatch ? senhaMatch[1] : 'Consulte o administrador';

                        if (resultadoGuest.includes('erro') || resultadoGuest.includes('Erro')) {
                            await bot.say({
                                roomId: message.channel || message.roomId,
                                text: resultadoGuest,
                                attachments: [{
                                    contentType: "application/vnd.microsoft.card.adaptive",
                                    content: guestCards.criarCardErroGuest(resultadoGuest)
                                }]
                            });
                        } else {
                            await bot.say({
                                roomId: message.channel || message.roomId,
                                text: `Acesso criado! Usuário: ${guestEmail} | Senha: ${senha}`,
                                attachments: [{
                                    contentType: "application/vnd.microsoft.card.adaptive",
                                    content: guestCards.criarCardResultadoGuest(guestEmail.trim(), senha)
                                }]
                            });
                        }
                    } catch (error) {
                        console.error('Erro ao criar guest:', error);
                        await bot.say({
                            roomId: message.channel || message.roomId,
                            text: "Erro ao criar acesso guest.",
                            attachments: [{
                                contentType: "application/vnd.microsoft.card.adaptive",
                                content: guestCards.criarCardErroGuest("Não foi possível conectar ao servidor ISE.\n\nVerifique se você está conectado à VPN corporativa.")
                            }]
                        });
                    }
                    break;

                case '3':
                case 'dolar':
                    await sendDolarCard(bot, message);
                    break;

                default:
                    console.log('DEBUG action caiu no default:', action);
                    await bot.say({
                        roomId: message.channel || message.roomId,
                        text: 'Ação não reconhecida. Digite menu para ver as opções.'
                    });
            }
        } catch (err) {
            console.error('ERRO no switch do card_actions:', err);
        }
    });

    async function sendCiscoMenuCard(bot, message) {
        const roomId = message.channel || message.roomId;
        console.log('DEBUG sendCiscoMenuCard - roomId:', roomId);

        const menuCard = {
            type: "AdaptiveCard",
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            version: "1.3",
            body: [
                {
                    type: "Container",
                    style: "emphasis",
                    items: [{
                        type: "ColumnSet",
                        columns: [
                            { type: "Column", width: "auto", items: [{ type: "TextBlock", text: "📡", size: "ExtraLarge" }], verticalContentAlignment: "Center" },
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "Consulta Cisco", weight: "Bolder", size: "Large", color: "Accent" },
                                { type: "TextBlock", text: "Selecione o tipo de consulta", size: "Small", isSubtle: true, spacing: "None" }
                            ], verticalContentAlignment: "Center" }
                        ]
                    }]
                },
                // Opção "End-of-Life por Part Number"
                {
                    type: "Container",
                    spacing: "Medium",
                    selectAction: { type: "Action.Submit", data: { action: "cisco_pn_input" } }, // Torna o container clicável
                    items: [{
                        type: "ColumnSet",
                        columns: [
                            { type: "Column", width: "auto", items: [{ type: "TextBlock", text: "🏷️", size: "Large" }], verticalContentAlignment: "Center" },
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "End-of-Life por Part Number", weight: "Bolder" },
                                { type: "TextBlock", text: "Consulta EOX: datas de fim de venda, suporte e vida útil", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                            ]}
                        ]
                    }]
                },
                // Opção "Cobertura por Serial Number"
                {
                    type: "Container",
                    separator: true,
                    spacing: "Medium", // Adicionado spacing para consistência
                    selectAction: { type: "Action.Submit", data: { action: "cisco_sn_input" } }, // Torna o container clicável
                    items: [{
                        type: "ColumnSet",
                        columns: [
                            { type: "Column", width: "auto", items: [{ type: "TextBlock", text: "🔍", size: "Large" }], verticalContentAlignment: "Center" },
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "Cobertura por Serial Number", weight: "Bolder" },
                                { type: "TextBlock", text: "Verifica garantia, contrato de serviço e informações", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                            ]}
                        ]
                    }]
                }
            ],
            actions: [
                { type: "Action.Submit", title: "🏷️ Consultar Part Number", style: "positive", data: { action: "cisco_pn_input" } },
                { type: "Action.Submit", title: "🔍 Consultar Serial Number", data: { action: "cisco_sn_input" } },
                { type: "Action.Submit", title: "↩️ Voltar ao Menu", data: { action: "menu" } }
            ]
        };

        await bot.say({
            roomId,
            text: "Consulta Cisco - Escolha: Part Number ou Serial Number",
            attachments: [{ contentType: "application/vnd.microsoft.card.adaptive", content: menuCard }]
        });

        console.log('DEBUG sendCiscoMenuCard - card enviado com sucesso');
    }

    async function sendDolarCard(bot, message) {
        const roomId = message.channel || message.roomId;
        console.log('DEBUG sendDolarCard - roomId:', roomId);

        const resultado = await dolarDetalhado();

        if (!resultado.success) {
            await bot.say({ roomId, text: resultado.message });
            return;
        }

        const dolarCard = {
            type: "AdaptiveCard",
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            version: "1.3",
            body: [
                {
                    type: "Container",
                    style: "emphasis",
                    items: [{
                        type: "ColumnSet",
                        columns: [
                            { type: "Column", width: "auto", items: [{ type: "TextBlock", text: "💵", size: "ExtraLarge" }], verticalContentAlignment: "Center" },
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "Cotação do Dólar", weight: "Bolder", size: "Large", color: "Accent" },
                                { type: "TextBlock", text: "PTAX - Banco Central do Brasil", size: "Small", isSubtle: true, spacing: "None" }
                            ], verticalContentAlignment: "Center" }
                        ]
                    }]
                },
                {
                    type: "Container",
                    spacing: "Medium",
                    items: [{
                        type: "ColumnSet",
                        columns: [
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "COMPRA", horizontalAlignment: "Center", size: "Small", isSubtle: true },
                                { type: "TextBlock", text: `R$ ${resultado.compra}`, horizontalAlignment: "Center", size: "ExtraLarge", weight: "Bolder", color: "Good", spacing: "None" }
                            ]},
                            { type: "Column", width: "auto", items: [{ type: "TextBlock", text: "|", size: "ExtraLarge", isSubtle: true }], verticalContentAlignment: "Center" },
                            { type: "Column", width: "stretch", items: [
                                { type: "TextBlock", text: "VENDA", horizontalAlignment: "Center", size: "Small", isSubtle: true },
                                { type: "TextBlock", text: `R$ ${resultado.venda}`, horizontalAlignment: "Center", size: "ExtraLarge", weight: "Bolder", color: "Accent", spacing: "None" }
                            ]}
                        ]
                    }]
                },
                {
                    type: "Container",
                    spacing: "Medium",
                    separator: true,
                    items: [{
                        type: "FactSet",
                        facts: [
                            { title: "📅 Data", value: resultado.dataConsulta },
                            { title: "🕐 Atualização", value: resultado.dataHora },
                            { title: "📊 Boletim", value: resultado.tipoBoletim || "PTAX" }
                        ]
                    }]
                }
            ],
            actions: [
                { type: "Action.Submit", title: "🔄 Atualizar", data: { action: "3" } },
                { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
            ]
        };

        await bot.say({
            roomId,
            text: `Dólar PTAX - Compra: R$ ${resultado.compra} | Venda: R$ ${resultado.venda}`,
            attachments: [{ contentType: "application/vnd.microsoft.card.adaptive", content: dolarCard }]
        });

        console.log('DEBUG sendDolarCard - card enviado com sucesso');
    }

    async function sendMenuCard(bot, message) {
        const roomId = message.channel || message.roomId;
        console.log('DEBUG sendMenuCard - roomId:', roomId);

        const menuCard = {
            type: "AdaptiveCard",
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            version: "1.3",
            body: [
                {
                    type: "Container",
                    style: "emphasis",
                    items: [
                        { type: "TextBlock", text: "🤖 Bot 2S - Menu Principal", weight: "Bolder", size: "Large", horizontalAlignment: "Center", color: "Accent" },
                        { type: "TextBlock", text: "Selecione uma das opções abaixo:", horizontalAlignment: "Center", spacing: "Small", isSubtle: true }
                    ]
                },
                // Opção "Consulta Cisco"
                {
                    type: "Container",
                    spacing: "Medium",
                    selectAction: { type: "Action.Submit", data: { action: "1" } }, // Torna o container clicável
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [{ type: "TextBlock", text: "📡", size: "Large" }],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        { type: "TextBlock", text: "Consulta Cisco", weight: "Bolder" },
                                        { type: "TextBlock", text: "EOX, End-of-Life e cobertura por Serial Number", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                                    ]
                                }
                            ]
                        }
                    ]
                },
                // Opção "Rede Guest"
                {
                    type: "Container",
                    separator: true,
                    spacing: "Medium",
                    selectAction: { type: "Action.Submit", data: { action: "2" } }, // Torna o container clicável
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [{ type: "TextBlock", text: "🌐", size: "Large" }],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        { type: "TextBlock", text: "Rede Guest", weight: "Bolder" },
                                        { type: "TextBlock", text: "Credenciais de acesso à rede Wi-Fi visitantes", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                                    ]
                                }
                            ]
                        }
                    ]
                },
                // Opção "Cotação Dólar"
                {
                    type: "Container",
                    separator: true,
                    spacing: "Medium",
                    selectAction: { type: "Action.Submit", data: { action: "3" } }, // Torna o container clicável
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [{ type: "TextBlock", text: "💵", size: "Large" }],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        { type: "TextBlock", text: "Cotação Dólar", weight: "Bolder" },
                                        { type: "TextBlock", text: "Valor atual do dólar PTAX (Banco Central)", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ],
            actions: [
                { type: "Action.Submit", title: "📡 Consulta Cisco", style: "positive", data: { action: "1" } },
                { type: "Action.Submit", title: "🌐 Rede Guest", data: { action: "2" } },
                { type: "Action.Submit", title: "💵 Dólar", data: { action: "3" } }
            ]
        };

        await bot.say({
            roomId,
            text: "Menu Principal - Digite: 1 (Cisco), 2 (Guest), 3 (Dólar)",
            attachments: [{ contentType: "application/vnd.microsoft.card.adaptive", content: menuCard }]
        });

        console.log('DEBUG sendMenuCard - card enviado com sucesso');
    }
}