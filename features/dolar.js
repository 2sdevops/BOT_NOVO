const { dolarDetalhado } = require('../Functions/dolar');
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');

module.exports = function (controller) {

    controller.hears(['3', 'dolar', 'dólar', 'cotacao', 'cotação'], 'message,direct_message', async (bot, message) => {
        if (!verificarDominio(message)) { await enviarMensagemBloqueio(bot, message); return; }

        const resultado = await dolarDetalhado();

        if (!resultado.success) {
            // Card de erro
            const errorCard = {
                type: "AdaptiveCard",
                $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
                version: "1.3",
                body: [
                    {
                        type: "Container",
                        style: "attention",
                        items: [
                            {
                                type: "TextBlock",
                                text: "⚠️ Cotação Indisponível",
                                weight: "Bolder",
                                size: "Medium"
                            },
                            {
                                type: "TextBlock",
                                text: resultado.message,
                                wrap: true,
                                spacing: "Small"
                            }
                        ]
                    }
                ],
                actions: [
                    {
                        type: "Action.Submit",
                        title: "🔄 Tentar Novamente",
                        data: { action: "3" }
                    },
                    {
                        type: "Action.Submit",
                        title: "📋 Menu",
                        data: { action: "menu" }
                    }
                ]
            };

            await bot.reply(message, {
                text: resultado.message,
                attachments: [{
                    contentType: "application/vnd.microsoft.card.adaptive",
                    content: errorCard
                }]
            });
            return;
        }

        // Card de sucesso com a cotação
        const dolarCard = {
            type: "AdaptiveCard",
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            version: "1.3",
            body: [
                {
                    type: "Container",
                    style: "emphasis",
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
                                            size: "ExtraLarge"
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
                                            text: "Cotação do Dólar",
                                            weight: "Bolder",
                                            size: "Large",
                                            color: "Accent"
                                        },
                                        {
                                            type: "TextBlock",
                                            text: "PTAX - Banco Central do Brasil",
                                            size: "Small",
                                            isSubtle: true,
                                            spacing: "None"
                                        }
                                    ],
                                    verticalContentAlignment: "Center"
                                }
                            ]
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
                                    width: "stretch",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "COMPRA",
                                            horizontalAlignment: "Center",
                                            size: "Small",
                                            isSubtle: true
                                        },
                                        {
                                            type: "TextBlock",
                                            text: `R$ ${resultado.compra}`,
                                            horizontalAlignment: "Center",
                                            size: "ExtraLarge",
                                            weight: "Bolder",
                                            color: "Good",
                                            spacing: "None"
                                        }
                                    ]
                                },
                                {
                                    type: "Column",
                                    width: "auto",
                                    items: [
                                        {
                                            type: "TextBlock",
                                            text: "|",
                                            size: "ExtraLarge",
                                            isSubtle: true,
                                            horizontalAlignment: "Center"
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
                                            text: "VENDA",
                                            horizontalAlignment: "Center",
                                            size: "Small",
                                            isSubtle: true
                                        },
                                        {
                                            type: "TextBlock",
                                            text: `R$ ${resultado.venda}`,
                                            horizontalAlignment: "Center",
                                            size: "ExtraLarge",
                                            weight: "Bolder",
                                            color: "Accent",
                                            spacing: "None"
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                },
                {
                    type: "Container",
                    spacing: "Medium",
                    separator: true,
                    items: [
                        {
                            type: "FactSet",
                            facts: [
                                {
                                    title: "📅 Data",
                                    value: resultado.dataConsulta
                                },
                                {
                                    title: "🕐 Atualização",
                                    value: resultado.dataHora
                                },
                                {
                                    title: "📊 Boletim",
                                    value: resultado.tipoBoletim || "PTAX"
                                }
                            ]
                        }
                    ]
                }
            ],
            actions: [
                {
                    type: "Action.Submit",
                    title: "🔄 Atualizar",
                    data: { action: "3" }
                },
                {
                    type: "Action.Submit",
                    title: "📋 Menu",
                    data: { action: "menu" }
                }
            ]
        };

        await bot.reply(message, {
            text: `Dólar PTAX - Compra: R$ ${resultado.compra} | Venda: R$ ${resultado.venda} (${resultado.dataHora})`,
            attachments: [{
                contentType: "application/vnd.microsoft.card.adaptive",
                content: dolarCard
            }]
        });
    });

    controller.commandHelp.push({ command: '3 - Cotação Dólar', text: 'Consultar valor atual do dólar PTAX' });
}
