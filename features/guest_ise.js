const { guest_main } = require('../Functions/guest');
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');

module.exports = function (controller) {

    // Handler principal - mostra card para criar usuário guest
    controller.hears(['2', 'guest'], 'message,direct_message', async (bot, message) => {
        if (!verificarDominio(message)) { await enviarMensagemBloqueio(bot, message); return; }
        await enviarMenuGuest(bot, message);
    });

    controller.commandHelp.push({ command: '2 - Rede Guest', text: 'Criar usuário na rede Wi-Fi Guest' });
};

// Função para enviar o menu/formulário de Guest
async function enviarMenuGuest(bot, message) {
    const guestCard = {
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
                                items: [{ type: "TextBlock", text: "🌐", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Rede Wi-Fi Guest", weight: "Bolder", size: "Large", color: "Accent" },
                                    { type: "TextBlock", text: "Criar credenciais para visitantes", size: "Small", isSubtle: true, spacing: "None" }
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
                        text: "Preencha os dados do visitante para criar o acesso à rede Guest:",
                        wrap: true
                    },
                    {
                        type: "TextBlock",
                        text: "E-mail do visitante *",
                        weight: "Bolder",
                        spacing: "Medium"
                    },
                    {
                        type: "Input.Text",
                        id: "guest_email",
                        placeholder: "visitante@empresa.com",
                        style: "email"
                    },
                    {
                        type: "TextBlock",
                        text: "Nome do visitante",
                        weight: "Bolder",
                        spacing: "Medium"
                    },
                    {
                        type: "Input.Text",
                        id: "guest_nome",
                        placeholder: "Nome completo (opcional)"
                    }
                ]
            },
            {
                type: "Container",
                spacing: "Medium",
                items: [
                    {
                        type: "TextBlock",
                        text: "📶 Rede: **2S-Guest**",
                        size: "Small"
                    },
                    {
                        type: "TextBlock",
                        text: "⏱️ Validade: **24 horas**",
                        size: "Small",
                        spacing: "None"
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔑 Criar Acesso", style: "positive", data: { action: "criar_guest" } },
            { type: "Action.Submit", title: "↩️ Voltar ao Menu", data: { action: "menu" } }
        ]
    };

    await bot.reply(message, {
        text: "Rede Guest - Preencha o e-mail do visitante para criar o acesso",
        attachments: [{
            contentType: "application/vnd.microsoft.card.adaptive",
            content: guestCard
        }]
    });
}

// Card de resultado sucesso
function criarCardResultadoGuest(email, senha) {
    return {
        type: "AdaptiveCard",
        $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
        version: "1.3",
        body: [
            {
                type: "Container",
                style: "good",
                items: [
                    {
                        type: "ColumnSet",
                        columns: [
                            {
                                type: "Column",
                                width: "auto",
                                items: [{ type: "TextBlock", text: "✅", size: "ExtraLarge" }],
                                verticalContentAlignment: "Center"
                            },
                            {
                                type: "Column",
                                width: "stretch",
                                items: [
                                    { type: "TextBlock", text: "Acesso Criado!", weight: "Bolder", size: "Large", color: "Good" },
                                    { type: "TextBlock", text: "Credenciais da rede Guest", size: "Small", isSubtle: true, spacing: "None" }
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
                        type: "FactSet",
                        facts: [
                            { title: "📶 Rede", value: "2S-Guest" },
                            { title: "👤 Usuário", value: email },
                            { title: "🔑 Senha", value: senha }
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
                        type: "TextBlock",
                        text: "⏱️ Acesso válido por **24 horas**",
                        size: "Small",
                        isSubtle: true
                    },
                    {
                        type: "TextBlock",
                        text: "💡 Compartilhe essas credenciais com o visitante",
                        size: "Small",
                        isSubtle: true,
                        spacing: "None"
                    }
                ]
            }
        ],
        actions: [
            { type: "Action.Submit", title: "🔑 Criar Outro Acesso", data: { action: "guest" } },
            { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
        ]
    };
}

// Card de erro
function criarCardErroGuest(mensagem) {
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
                                    { type: "TextBlock", text: "Erro ao Criar Acesso", weight: "Bolder", size: "Medium" },
                                    { type: "TextBlock", text: "Não foi possível criar o usuário", size: "Small", isSubtle: true, spacing: "None" }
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
            { type: "Action.Submit", title: "🔄 Tentar Novamente", data: { action: "guest" } },
            { type: "Action.Submit", title: "📋 Menu", data: { action: "menu" } }
        ]
    };
}

// Exportar funções para uso no card_actions.js
module.exports.enviarMenuGuest = enviarMenuGuest;
module.exports.criarCardResultadoGuest = criarCardResultadoGuest;
module.exports.criarCardErroGuest = criarCardErroGuest;
