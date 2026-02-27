//
// Módulo de autorização por domínio de email
//
const axios = require('axios');

const ALLOWED_DOMAINS = (process.env.ALLOWED_DOMAINS || '2s.com.br')
    .split(',')
    .map(d => d.trim().toLowerCase());

console.log('✅ Domínios autorizados carregados:', ALLOWED_DOMAINS);

/**
 * Busca o email do usuário via API do Webex usando o personId.
 */
async function buscarEmailPorId(personId) {
    try {
        const response = await axios.get(`https://webexapis.com/v1/people/${personId}`, {
            headers: {
                Authorization: `Bearer ${process.env.WEBEX_ACCESS_TOKEN}`
            }
        });
        return response.data?.emails?.[0] || null;
    } catch (error) {
        console.log('⛔ Erro ao buscar email via API Webex:', error.message);
        return null;
    }
}

/**
 * Verifica se o remetente da mensagem pertence a um domínio autorizado.
 * Suporta tanto mensagens de texto (personEmail) quanto cliques em cards (personId via message.user).
 */
async function verificarDominio(message) {
    let email = (message.personEmail || '').toLowerCase();

    if (!email && message.user) {
        email = (await buscarEmailPorId(message.user) || '').toLowerCase();
    }

    if (!email || !email.includes('@')) {
        console.log(`⛔ Domínio não identificado - email não disponível na mensagem`);
        return false;
    }

    const domain = email.split('@')[1];
    const autorizado = ALLOWED_DOMAINS.includes(domain);

    if (!autorizado) {
        console.log(`⛔ Acesso negado para: ${email} (domínio: ${domain})`);
    } else {
        console.log(`✅ Acesso autorizado para: ${email}`);
    }
    return autorizado;
}

/**
 * Envia mensagem de bloqueio para usuários não autorizados.
 */
async function enviarMensagemBloqueio(bot, message) {
    await bot.reply(message, {
        markdown: '⛔ **Acesso negado.** Este bot é de uso exclusivo para colaboradores da 2S Inovações.'
    });
}

module.exports = { verificarDominio, enviarMensagemBloqueio };