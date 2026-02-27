
//
// Fallback Command
//
const { verificarDominio, enviarMensagemBloqueio } = require('../Functions/auth');

module.exports = function (controller) {

    controller.on( 'message,direct_message', async ( bot, message ) => {
        if (!verificarDominio(message)) { await enviarMensagemBloqueio(bot, message); return; }

        let markDown = `Desculpe, eu não entendi o que digitou.  \nTente digitar: menu `;

        await bot.reply( message, { markdown: markDown } );
    });
}