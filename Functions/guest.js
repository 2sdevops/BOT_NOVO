require('dotenv').config();
const axios = require('axios');
const https = require('https');

module.exports = { guest_main, testarConexaoISE };

const ISE_URL = process.env.ISE_URL || 'https://ise2s01.2s.com.br:9060';
const ISE_USERNAME = process.env.ISE_USERNAME;
const ISE_PASSWORD = process.env.ISE_PASSWORD;

// Configuração do axios para aceitar certificados auto-assinados (comum em ISE)
const axiosISE = axios.create({
    httpsAgent: new https.Agent({
        rejectUnauthorized: false
    }),
    timeout: 30000
});

/**
 * Testa conexão com o ISE
 */
async function testarConexaoISE() {
    try {
        console.log('🔍 Testando conexão com ISE:', ISE_URL);
        const response = await axiosISE.get(`${ISE_URL}/ers/config/guestuser`, {
            auth: {
                username: ISE_USERNAME,
                password: ISE_PASSWORD
            },
            headers: {
                'Accept': 'application/json'
            }
        });
        console.log('✅ Conexão com ISE estabelecida');
        return { success: true, message: 'Conexão com ISE estabelecida com sucesso!' };
    } catch (error) {
        console.error('❌ Erro ao conectar com ISE:', error.message);
        return { success: false, message: error.message };
    }
}

async function verifica_usuario(username) {
    try {
        console.log('🔍 Verificando se usuário existe:', username);
        await axiosISE.get(`${ISE_URL}/ers/config/guestuser/name/${username}`, {
            auth: {
                username: ISE_USERNAME,
                password: ISE_PASSWORD
            },
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        console.log('✅ Usuário já existe:', username);
        return true;
    } catch (error) {
        console.log('ℹ️ Usuário não existe, será criado:', username);
        return false;
    }
}



async function atualiza_guest(username) {
    const data = new Date();
    const strfromDate = `${data.getMonth() + 1}/${data.getDate()}/${data.getFullYear()} ${data.getHours()}:${data.getMinutes()}`;
    const strtoDate = `${data.getMonth() + 1}/${data.getDate() + 1}/${data.getFullYear()} 23:00`;

    const dados = {
        "GuestUser": {
            "name": "Visitante",
            "description": "Usuario Guest 2S",
            "guestType": "Convidado_API",
            "sponsorUserName": ISE_USERNAME,
            "guestInfo": {
                "userName": username,
                "emailAddress": username,
                "phoneNumber": "",
                "enabled": true,
                "smsServiceProvider": ""
            },
            "guestAccessInfo": {
                "validDays": 1,
                "fromDate": strfromDate,
                "toDate": strtoDate,
                "location": "Arizona"
            },
            "portalId": process.env.ISE_PORTAL_ID || "b2fea183-da44-4cdb-923c-3abc1b854ff0"
        }
    };

    try {
        console.log('🔄 Atualizando usuário guest:', username);
        await axiosISE.put(`${ISE_URL}/ers/config/guestuser/name/${username}`, dados, {
            auth: {
                username: ISE_USERNAME,
                password: ISE_PASSWORD
            },
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        console.log('✅ Usuário atualizado:', username);
        return true;
    } catch (error) {
        console.error('========== ERRO ATUALIZAR GUEST ==========');
        console.error('Status:', error.response?.status);
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Message:', error.message);
        console.error('==========================================');
        return false;
    }
}


async function cria_guest(username) {
    const data = new Date();
    const strfromDate = `${data.getMonth() + 1}/${data.getDate()}/${data.getFullYear()} ${data.getHours()}:${data.getMinutes()}`;
    const strtoDate = `${data.getMonth() + 1}/${data.getDate() + 1}/${data.getFullYear()} 23:00`;

    const dados = {
        "GuestUser": {
            "name": "Visitante",
            "description": "Usuario Guest 2S",
            "guestType": "Convidado_API",
            "sponsorUserName": ISE_USERNAME,
            "guestInfo": {
                "userName": username,
                "emailAddress": username,
                "phoneNumber": "",
                "enabled": true,
                "smsServiceProvider": ""
            },
            "guestAccessInfo": {
                "validDays": 1,
                "fromDate": strfromDate,
                "toDate": strtoDate,
                "location": "Arizona"
            },
            "portalId": process.env.ISE_PORTAL_ID || "b2fea183-da44-4cdb-923c-3abc1b854ff0"
        }
    };

    try {
        console.log('🆕 Criando novo usuário guest:', username);
        console.log('📅 Validade:', strfromDate, 'até', strtoDate);
        await axiosISE.post(`${ISE_URL}/ers/config/guestuser`, dados, {
            auth: {
                username: ISE_USERNAME,
                password: ISE_PASSWORD
            },
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        console.log('✅ Usuário criado com sucesso:', username);
        return true;
    } catch (error) {
        console.error('========== ERRO CRIAR GUEST ==========');
        console.error('Status:', error.response?.status);
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Message:', error.message);
        console.error('======================================');
        return false;
    }
}

async function password_guest(username) {
    try {
        console.log('🔑 Obtendo senha do usuário:', username);
        const response = await axiosISE.get(`${ISE_URL}/ers/config/guestuser/name/${username}`, {
            auth: {
                username: ISE_USERNAME,
                password: ISE_PASSWORD
            },
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            }
        });
        const senha = response.data.GuestUser.guestInfo.password;
        console.log('✅ Senha obtida com sucesso');
        return senha;
    } catch (error) {
        console.error('========== ERRO OBTER SENHA ==========');
        console.error('Status:', error.response?.status);
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Message:', error.message);
        console.error('======================================');
        return null;
    }
}

async function guest_main(username) {
    console.log('========================================');
    console.log('🌐 Iniciando criação de usuário Guest');
    console.log('👤 Email:', username);
    console.log('🔗 ISE URL:', ISE_URL);
    console.log('========================================');

    // Verifica se as credenciais estão configuradas
    if (!ISE_USERNAME || !ISE_PASSWORD) {
        console.error('❌ Credenciais ISE não configuradas no .env');
        return 'Erro: Credenciais do ISE não configuradas. Verifique ISE_USERNAME e ISE_PASSWORD no arquivo .env';
    }

    const usuarioExiste = await verifica_usuario(username);

    if (usuarioExiste) {
        await atualiza_guest(username);
        const senha = await password_guest(username);
        if (!senha) {
            return 'Erro ao obter a senha do usuário. Tente novamente.';
        }
        console.log('✅ Processo concluído - Usuário atualizado');
        return `Segue abaixo as credenciais de acesso a rede Guest 2S\n\nUsuário: ${username}\n\nSenha: ${senha}`;
    }

    const criado = await cria_guest(username);
    if (!criado) {
        return 'Ocorreu um erro ao tentar criar o usuário na rede Guest.\n\nVerifique se está conectado à VPN e tente novamente.\n\nCaso o erro persista, entre em contato com o administrador.';
    }

    const senha = await password_guest(username);
    if (!senha) {
        return 'Usuário criado, mas não foi possível obter a senha. Tente consultar novamente.';
    }
    console.log('✅ Processo concluído - Novo usuário criado');
    return `Usuário criado com sucesso!\n\nUsuário: ${username}\n\nSenha: ${senha}`;
}









  
  
