//
// Welcome message
// sent as the bot is added to a Room
//
module.exports = function (controller) {

    controller.on('memberships.created', async (bot, message) => {

        // If the person being added to a space isn't the bot, exit
        if (message.data.personId != controller.adapter.identity.id) return;

        const isGroup = message.data.roomType === 'group';
        const botName = controller.adapter.identity.displayName;

        const welcomeCard = {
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
                                            text: "🤖",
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
                                            text: `Olá! Eu sou o ${botName}`,
                                            weight: "Bolder",
                                            size: "Large",
                                            color: "Accent"
                                        },
                                        {
                                            type: "TextBlock",
                                            text: "Seu assistente virtual da 2S",
                                            spacing: "None",
                                            isSubtle: true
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
                            type: "TextBlock",
                            text: "Estou aqui para ajudar você com:",
                            wrap: true
                        },
                        {
                            type: "FactSet",
                            facts: [
                                { title: "📡", value: "Consultas de equipamentos Cisco (EOX/SN)" },
                                { title: "🌐", value: "Acesso à rede Guest" },
                                { title: "💵", value: "Cotação do dólar PTAX" }
                            ]
                        }
                    ]
                },
                isGroup ? {
                    type: "Container",
                    style: "warning",
                    spacing: "Medium",
                    items: [
                        {
                            type: "TextBlock",
                            text: "⚠️ Este é um espaço em grupo. Me mencione para interagir!",
                            wrap: true,
                            size: "Small"
                        }
                    ]
                } : null
            ].filter(Boolean),
            actions: [
                {
                    type: "Action.Submit",
                    title: "📋 Abrir Menu",
                    data: { action: "menu" }
                }
            ]
        };

        await bot.reply(message, {
            text: `Olá! Eu sou o ${botName}. Digite "menu" para ver os comandos disponíveis.`,
            attachments: [{
                contentType: "application/vnd.microsoft.card.adaptive",
                content: welcomeCard
            }]
        });
    });
}
