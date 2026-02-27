const { consultar_pn, consultar_sn } = require('../Functions/Cisco_2s');
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');

module.exports = function (controller) {

    // Handler principal - mostra menu de escolha
    controller.hears(['1', 'eox', 'cisco'], 'message,direct_message', async (bot, message) => {
        if (!verificarDominio(message)) { await enviarMensagemBloqueio(bot, message); return; }
        await enviarMenuCisco(bot, message);
    });

    controller.commandHelp.push({ command: '1 - Consulta Cisco', text: 'Consultar EOX (PN) ou Cobertura (SN)' });
};

// Função para enviar o menu de consulta Cisco
async function enviarMenuCisco(bot, message) {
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
                        type: "ColumnSet",
                        columns: [
                            {
                                type: "Column",
                                width: "auto",
                                items: [{ type: "TextBlock", text: "📡", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Consulta Cisco", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: "Selecione o tipo de consulta", size: "Small", isSubtle: true, spacing: "None" }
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
                                width: "auto",
                                items: [{ type: "TextBlock", text: "🏷️", size: "Large" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "End-of-Life por Part Number", weight: "Bolder" },
                                    { type: "TextBlock", text: "Consulta EOX: datas de fim de venda, suporte e vida útil", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                                ]
                            }
                        ]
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
                                items: [{ type: "TextBlock", text: "🔍", size: "Large" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Cobertura por Serial Number", weight: "Bolder" },
                                    { type: "TextBlock", text: "Verifica garantia, contrato de serviço e informações do equipamento", wrap: true, size: "Small", isSubtle: true, spacing: "None" }
                                ]
                            }
                        ]
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🏷️ Consultar Part Number", style: "positive", data: { action: "cisco_pn_input" } },
            { type: "Action.Submit", title: "🔍 Consultar Serial Number", data: { action: "cisco_sn_input" } },
            { type: "Action.Submit", title: "↩️ Voltar ao Menu", data: { action: "menu" } }
        ]
    };

    await bot.reply(message, {
        text: "Consulta Cisco - Escolha: Part Number ou Serial Number",
        attachments: [{
            contentType: "application/vnd.microsoft.card.adaptive",
            content: menuCard
        }]
    });
}

// Card para input de Part Number
function criarCardInputPN() {
    return {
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
                                items: [{ type: "TextBlock", text: "🏷️", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Consulta EOX", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: "End-of-Life por Part Number", size: "Small", isSubtle: true, spacing: "None" }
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
                    { type: "TextBlock", text: "Digite o Part Number do equipamento Cisco:", wrap: true },
                    {
                        type: "Input.Text",
                        id: "pn_input",
                        placeholder: "Ex: WS-C2960-24PC-L",
                        style: "text"
                    },
                    { type: "TextBlock", text: "💡 Para múltiplos PNs, separe por vírgula sem espaços", size: "Small", isSubtle: true, spacing: "Small" }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔍 Consultar", style: "positive", data: { action: "consultar_pn" } },
            { type: "Action.Submit", title: "↩️ Voltar", data: { action: "cisco_menu" } }
        ]
    };
}

// Card para input de Serial Number
function criarCardInputSN() {
    return {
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
                                items: [{ type: "TextBlock", text: "🔍", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Consulta Cobertura", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: "Informações por Serial Number", size: "Small", isSubtle: true, spacing: "None" }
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
                    { type: "TextBlock", text: "Digite o Serial Number do equipamento Cisco:", wrap: true },
                    {
                        type: "Input.Text",
                        id: "sn_input",
                        placeholder: "Ex: FCH2226VA2J",
                        style: "text"
                    },
                    { type: "TextBlock", text: "💡 Para múltiplos SNs, separe por vírgula sem espaços", size: "Small", isSubtle: true, spacing: "Small" }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔍 Consultar", style: "positive", data: { action: "consultar_sn" } },
            { type: "Action.Submit", title: "↩️ Voltar", data: { action: "cisco_menu" } }
        ]
    };
}

// Card de resultado PN
function criarCardResultadoPN(pn, mensagem) {
    return {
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
                                items: [{ type: "TextBlock", text: "🏷️", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Resultado EOX", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: `Consulta: ${pn.toUpperCase()}`, size: "Small", isSubtle: true, spacing: "None" }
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
                        type: "TextBlock",
                        text: mensagem,
                        wrap: true,
                        size: "Small"
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔄 Nova Consulta PN", data: { action: "cisco_pn_input" } },
            { type: "Action.Submit", title: "🔍 Consultar SN", data: { action: "cisco_sn_input" } },
            { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
        ]
    };
}

// Card de resultado SN
function criarCardResultadoSN(sn, mensagem) {
    return {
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
                                items: [{ type: "TextBlock", text: "🔍", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Resultado Cobertura", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: `Consulta: ${sn.toUpperCase()}`, size: "Small", isSubtle: true, spacing: "None" }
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
                        type: "TextBlock",
                        text: mensagem,
                        wrap: true,
                        size: "Small"
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔄 Nova Consulta SN", data: { action: "cisco_sn_input" } },
            { type: "Action.Submit", title: "🏷️ Consultar PN", data: { action: "cisco_pn_input" } },
            { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
        ]
    };
}

// Card de erro
function criarCardErro(tipo, mensagem) {
    return {
        type: "AdaptiveCard",
        $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
        version: "1.3",
        body: [
            {
                type: "Container",
                style: "attention",
                items: [
                    {
                        type: "ColumnSet",
                        columns: [
                            {
                                type: "Column",
                                width: "auto",
                                items: [{ type: "TextBlock", text: "⚠️", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Erro na Consulta", weight: "Bolder", size: "Medium" },
                                    { type: "TextBlock", text: tipo, size: "Small", isSubtle: true, spacing: "None" }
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
                        type: "TextBlock",
                        text: mensagem,
                        wrap: true
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔄 Tentar Novamente", data: { action: tipo === "Part Number" ? "cisco_pn_input" : "cisco_sn_input" } },
            { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
        ]
    };
}

// Exportar funções para uso no card_actions.js
module.exports.enviarMenuCisco = enviarMenuCisco;
module.exports.criarCardInputPN = criarCardInputPN;
module.exports.criarCardInputSN = criarCardInputSN;
module.exports.criarCardResultadoPN = criarCardResultadoPN;
module.exports.criarCardResultadoSN = criarCardResultadoSN;
module.exports.criarCardErro = criarCardErro;
module.exports.consultar_pn = consultar_pn;
module.exports.consultar_sn = consultar_sn;
