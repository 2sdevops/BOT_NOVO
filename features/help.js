//
// Command: help/menu
//
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');

module.exports = function (controller) {

    controller.hears(['help', 'oi', 'ola', 'olá', 'opa', 'ei', 'ooi', 'menu', 'Menu', 'inicio', 'início'], 'message,direct_message', async (bot, message) => {
        if (!verificarDominio(message)) { await enviarMensagemBloqueio(bot, message); return; }

        const menuCard = {
            type: "AdaptiveCard",
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            version: "1.3",
            body: [
                {
                    type: "Container",
                    style: "emphasis",
                    items: [
                        {
                            type: "TextBlock",
                            text: "🤖 Bot 2S - Menu Principal",
                            weight: "Bolder",
                            size: "Large",
                            horizontalAlignment: "Center",
                            color: "Accent"
                        },
                        {
                            type: "TextBlock",
                            text: "Selecione uma das opções abaixo:",
                            horizontalAlignment: "Center",
                            spacing: "Small",
                            isSubtle: true
                        }
                    ]
                },
                {
                    type: "Container",
                    spacing: "Medium",
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "📡",
                                            size: "Large"
                                        }
                                    ],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "Consulta Cisco",
                                            weight: "Bolder"
                                        },
                                        {
                                            type: "TextBlock",
                                            text: "End-of-Sale, End-of-Support e cobertura por Serial Number",
                                            wrap: true,
                                            size: "Small",
                                            isSubtle: true,
                                            spacing: "None"
                                        }
                                    ]
                                }
                            ],
                            selectAction: {
                                type: "Action.Submit",
                                data: { action: "1" }
                            }
                        }
                    ]
                },
                {
                    type: "Container",
                    separator: true,
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "🌐",
                                            size: "Large"
                                        }
                                    ],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "Rede Guest",
                                            weight: "Bolder"
                                        },
                                        {
                                            type: "TextBlock",
                                            text: "Obter credenciais de acesso à rede Wi-Fi de visitantes",
                                            wrap: true,
                                            size: "Small",
                                            isSubtle: true,
                                            spacing: "None"
                                        }
                                    ]
                                }
                            ],
                            selectAction: {
                                type: "Action.Submit",
                                data: { action: "2" }
                            }
                        }
                    ]
                },
                {
                    type: "Container",
                    separator: true,
                    items: [
                        {
                            type: "ColumnSet",
                            columns: [
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "💵",
                                            size: "Large"
                                        }
                                    ],
                                    verticalContentAlignment: "Center"
                                },
                                {
                                    type: "Column",
                                    width: "stretch",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "Cotação Dólar",
                                            weight: "Bolder"
                                        },
                                        {
                                            type: "TextBlock",
                                            text: "Valor atual do dólar PTAX (Banco Central)",
                                            wrap: true,
                                            size: "Small",
                                            isSubtle: true,
                                            spacing: "None"
                                        }
                                    ]
                                }
                            ],
                            selectAction: {
                                type: "Action.Submit",
                                data: { action: "3" }
                            }
                        }
                    ]
                }
            ],
            actions: [
                {
                    type: "Action.Submit",
                    title: "📡 Consulta Cisco",
                    style: "positive",
                    data: { action: "1" }
                },
                {
                    type: "Action.Submit",
                    title: "🌐 Rede Guest",
                    data: { action: "2" }
                },
                {
                    type: "Action.Submit",
                    title: "💵 Dólar",
                    data: { action: "3" }
                }
            ]
        };

        await bot.reply(message, {
            text: "Menu Principal - Digite: 1 (Cisco), 2 (Guest), 3 (Dólar)",
            attachments: [{
                contentType: "application/vnd.microsoft.card.adaptive",
                content: menuCard
            }]
        });
    });
}
