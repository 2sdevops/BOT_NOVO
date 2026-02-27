module.exports = { consultar_pn, consultar_sn, testarConexao }

require('dotenv').config();
const axios = require("axios");

// Cache do token para evitar requisições desnecessárias
let tokenCache = {
    token: null,
    expiry: null
};

/**
 * Gera token OAuth2 para APIs da Cisco
 * Documentação: https://developer.cisco.com/docs/support-apis/
 */
async function geraToken() {
    // Verifica se tem token em cache válido (com margem de 5 minutos)
    if (tokenCache.token && tokenCache.expiry && Date.now() < tokenCache.expiry - 300000) {
        console.log('🔄 Usando token Cisco do cache (válido por mais', Math.round((tokenCache.expiry - Date.now()) / 60000), 'minutos)');
        return tokenCache.token;
    }

    const clientId = process.env.CISCO_CLIENT_ID;
    const clientSecret = process.env.CISCO_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error('Credenciais Cisco não configuradas. Verifique CISCO_CLIENT_ID e CISCO_CLIENT_SECRET no .env');
    }

    try {
        // O corpo deve ser enviado como x-www-form-urlencoded
        const params = new URLSearchParams();
        params.append('grant_type', 'client_credentials');
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);

        const response = await axios.post('https://id.cisco.com/oauth2/default/v1/token', params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            }
        });

        // Armazena token em cache
        tokenCache.token = response.data.access_token;
        // Token expira em 1 hora (3600 segundos) por padrão
        tokenCache.expiry = Date.now() + (response.data.expires_in || 3600) * 1000;

        console.log('✅ Token Cisco gerado com sucesso. Expira em:', response.data.expires_in, 'segundos');
        return response.data.access_token;

    } catch (error) {
        console.error('========== ERRO AUTENTICAÇÃO CISCO ==========');
        console.error('Status:', error.response?.status);
        console.error('Status Text:', error.response?.statusText);
        console.error('Headers:', JSON.stringify(error.response?.headers, null, 2));
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        console.error('=============================================');
        throw new Error('Falha na autenticação com a API Cisco. Verifique suas credenciais.');
    }
}

/**
 * Testa a conexão com a API Cisco
 */
async function testarConexao() {
    try {
        const token = await geraToken();
        return { success: true, message: 'Conexão com API Cisco estabelecida com sucesso!' };
    } catch (error) {
        return { success: false, message: error.message };
    }
}

/**
 * Consulta informações EOX por Part Number (Product ID)
 * API: https://apix.cisco.com/supporttools/eox/rest/5/EOXByProductID/{pageIndex}/{productID}
 * Suporta até 20 PNs separados por vírgula
 */
async function consultar_pn(pn_recebido) {
    try {
        const tokenGerado = await geraToken();

        // Remove espaços e formata o PN
        const pn = pn_recebido.trim().toUpperCase();

        console.log('🔍 Consultando EOX para PN:', pn);
        const response = await axios.get(`https://apix.cisco.com/supporttools/eox/rest/5/EOXByProductID/1/${encodeURIComponent(pn)}`, {
            headers: {
                'Authorization': `Bearer ${tokenGerado}`,
                'Accept': 'application/json'
            },
            timeout: 30000 // 30 segundos de timeout
        });

        console.log('✅ Resposta EOX recebida. Status:', response.status);

        // Verifica se há registros
        if (!response.data.EOXRecord || response.data.EOXRecord.length === 0) {
            console.log('⚠️ Nenhum registro EOX encontrado para:', pn);
            return {
                success: false,
                message: `Nenhum registro EOX encontrado para o PN: ${pn}\n\nVerifique se o Part Number está correto.`
            };
        }

        // Processa múltiplos PNs se houver
        const registros = response.data.EOXRecord;
        let retorno = '';

        for (const registro of registros) {
            // Verifica se o registro tem erro
            if (registro.EOXError && registro.EOXError.ErrorID) {
                retorno += `**${registro.EOXError.ErrorDataValue || 'PN'}**: ${registro.EOXError.ErrorDescription}\n\n`;
                continue;
            }

            // Formata as datas (podem vir vazias)
            const eolAnnouncement = registro.EOXExternalAnnouncementDate?.value || 'Não disponível';
            const endOfSale = registro.EndOfSaleDate?.value || 'Não disponível';
            const endOfSoftware = registro.EndOfSWMaintenanceReleases?.value || 'Não disponível';
            const endOfSupport = registro.LastDateOfSupport?.value || 'Não disponível';
            const endOfVulnerability = registro.EndOfSecurityVulSupportDate?.value || 'Não disponível';

            retorno += `**Modelo:** ${registro.EOLProductID}\n`;
            retorno += `**Descrição:** ${registro.ProductIDDescription || 'N/A'}\n\n`;
            retorno += `📅 **Anúncio EOL:** ${eolAnnouncement}\n`;
            retorno += `🛒 **End of Sale:** ${endOfSale}\n`;
            retorno += `💿 **End of SW Maintenance:** ${endOfSoftware}\n`;
            retorno += `🔒 **End of Vulnerability Support:** ${endOfVulnerability}\n`;
            retorno += `🔧 **End of Support:** ${endOfSupport}\n`;

            // Produto de migração sugerido
            if (registro.EOXMigrationDetails?.MigrationProductId) {
                retorno += `\n🔄 **Migração sugerida:** ${registro.EOXMigrationDetails.MigrationProductId}`;
                if (registro.EOXMigrationDetails.MigrationProductName) {
                    retorno += ` (${registro.EOXMigrationDetails.MigrationProductName})`;
                }
            }

            retorno += '\n\n---\n\n';
        }

        return { success: true, message: retorno.trim() };

    } catch (error) {
        console.error('========== ERRO CONSULTA EOX (PN) ==========');
        console.error('URL:', `https://apix.cisco.com/supporttools/eox/rest/5/EOXByProductID/1/${pn}`);
        console.error('Status:', error.response?.status);
        console.error('Status Text:', error.response?.statusText);
        console.error('Headers:', JSON.stringify(error.response?.headers, null, 2));
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        console.error('=============================================');

        // Trata erros específicos da API
        if (error.response?.status === 401) {
            // Limpa cache do token
            tokenCache.token = null;
            return { success: false, message: 'Erro de autenticação. Tente novamente.' };
        }

        if (error.response?.status === 404) {
            return { success: false, message: 'Part Number não encontrado no sistema Cisco EOX.' };
        }

        if (error.response?.status === 403) {
            return {
                success: false,
                message: 'Acesso negado à API Cisco EOX.\n\nVerifique se sua aplicação tem permissão para acessar a API EOX no Cisco API Console (https://apiconsole.cisco.com).'
            };
        }

        if (error.response?.status === 500 || error.response?.status === 502 || error.response?.status === 503) {
            return {
                success: false,
                message: `Servidor Cisco indisponível (erro ${error.response?.status}).\n\nTente novamente em alguns minutos.`
            };
        }

        // Trata erro de timeout
        if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
            return {
                success: false,
                message: 'Timeout ao conectar com a API Cisco.\n\nVerifique se você está conectado à VPN corporativa ou se a rede permite acesso a apix.cisco.com'
            };
        }

        // Trata erro de conexão
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            return {
                success: false,
                message: 'Não foi possível conectar à API Cisco.\n\nVerifique sua conexão de internet.'
            };
        }

        return {
            success: false,
            message: `Erro ao consultar PN: ${error.response?.data?.message || error.message || 'Erro desconhecido'}`
        };
    }
}

/**
 * Consulta informações de cobertura por Serial Number
 * API SN2Info: https://apix.cisco.com/sn2info/v2/coverage/status/serial_numbers/{sr_no}
 * Suporta até 75 SNs separados por vírgula
 */
async function consultar_sn(sn_recebido) {
    try {
        const tokenGerado = await geraToken();

        // Remove espaços e formata o SN
        const sn = sn_recebido.trim().toUpperCase();

        console.log('🔍 Consultando SN2Info para SN:', sn);
        const response = await axios.get(`https://apix.cisco.com/sn2info/v2/coverage/status/serial_numbers/${encodeURIComponent(sn)}`, {
            headers: {
                'Authorization': `Bearer ${tokenGerado}`,
                'Accept': 'application/json'
            },
            timeout: 30000 // 30 segundos de timeout
        });

        console.log('✅ Resposta SN2Info recebida. Status:', response.status);

        // Verifica se há registros
        if (!response.data.serial_numbers || response.data.serial_numbers.length === 0) {
            console.log('⚠️ Nenhum registro encontrado para SN:', sn);
            return {
                success: false,
                message: `Nenhum registro encontrado para o SN: ${sn}\n\nVerifique se o Serial Number está correto.`
            };
        }

        const registros = response.data.serial_numbers;
        let retorno = '';

        for (const sn_info of registros) {
            // Verifica se houve erro no registro
            if (sn_info.ErrorResponse) {
                retorno += `**${sn_info.sr_no}**: ${sn_info.ErrorResponse.ErrorDescription}\n\n`;
                continue;
            }

            const cobertura = sn_info.is_covered;
            const coberturaTexto = cobertura === 'YES' ? '✅ Sim' : '❌ Não';

            retorno += `**Serial Number:** ${sn_info.sr_no}\n`;
            retorno += `**Produto:** ${sn_info.orderable_pid || 'N/A'}\n\n`;

            retorno += `📋 **Cobertura por contrato:** ${coberturaTexto}\n`;

            if (sn_info.warranty_end_date) {
                retorno += `📅 **Fim da garantia:** ${sn_info.warranty_end_date}\n`;
            }

            if (sn_info.covered_product_line_end_date) {
                retorno += `📅 **Fim do contrato:** ${sn_info.covered_product_line_end_date}\n`;
            }

            if (sn_info.warranty_type) {
                retorno += `🏷️ **Tipo de garantia:** ${sn_info.warranty_type}\n`;
            }

            if (sn_info.warranty_type_description) {
                retorno += `📝 **Descrição:** ${sn_info.warranty_type_description}\n`;
            }

            if (sn_info.contract_site_customer_name) {
                retorno += `\n🏢 **Cliente:** ${sn_info.contract_site_customer_name}`;
            } else {
                retorno += `\n🏢 **Cliente:** Não vinculado a contrato 2S`;
            }

            retorno += '\n\n---\n\n';
        }

        return { success: true, message: retorno.trim() };

    } catch (error) {
        console.error('========== ERRO CONSULTA SN2INFO (SN) ==========');
        console.error('URL:', `https://apix.cisco.com/sn2info/v2/coverage/status/serial_numbers/${sn}`);
        console.error('Status:', error.response?.status);
        console.error('Status Text:', error.response?.statusText);
        console.error('Headers:', JSON.stringify(error.response?.headers, null, 2));
        console.error('Data:', JSON.stringify(error.response?.data, null, 2));
        console.error('Error Code:', error.code);
        console.error('Error Message:', error.message);
        console.error('================================================');

        // Trata erros específicos da API
        if (error.response?.status === 401) {
            tokenCache.token = null;
            return { success: false, message: 'Erro de autenticação. Tente novamente.' };
        }

        if (error.response?.status === 404) {
            return { success: false, message: 'Serial Number não encontrado no sistema Cisco.' };
        }

        if (error.response?.status === 403) {
            return {
                success: false,
                message: 'Acesso negado à API Cisco SN2Info.\n\nVerifique se sua aplicação tem permissão para acessar a API SN2Info no Cisco API Console (https://apiconsole.cisco.com).'
            };
        }

        if (error.response?.status === 500 || error.response?.status === 502 || error.response?.status === 503) {
            return {
                success: false,
                message: `Servidor Cisco indisponível (erro ${error.response?.status}).\n\nTente novamente em alguns minutos.`
            };
        }

        // Trata erro de timeout
        if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
            return {
                success: false,
                message: 'Timeout ao conectar com a API Cisco.\n\nVerifique se você está conectado à VPN corporativa ou se a rede permite acesso a apix.cisco.com'
            };
        }

        // Trata erro de conexão
        if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            return {
                success: false,
                message: 'Não foi possível conectar à API Cisco.\n\nVerifique sua conexão de internet.'
            };
        }

        return {
            success: false,
            message: `Erro ao consultar SN: ${error.response?.data?.message || error.message || 'Erro desconhecido'}`
        };
    }
}
