const { format } = require('date-fns');
const { ptBR } = require('date-fns/locale');
const axios = require("axios");

module.exports = { dolar, dolarDetalhado };

async function dolar() {
    const resultado = await dolarDetalhado();
    if (!resultado.success) {
        return resultado.message;
    }
    return `Dolar EUA PTAX - Venda: R$ ${resultado.venda}`;
}

async function dolarDetalhado() {
    const hoje = new Date();
    const dataFormatada = format(hoje, 'MM-dd-yyyy');

    try {
        const response = await axios.get(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaDia(moeda=@moeda,dataCotacao=@dataCotacao)?@moeda=%27USD%27&@dataCotacao=%27${dataFormatada}%27&$top=100&$format=json&$select=cotacaoCompra,cotacaoVenda,dataHoraCotacao,tipoBoletim`);
        const lista = response.data.value;

        if (!lista || lista.length === 0) {
            return {
                success: false,
                message: 'Cotação do dólar ainda não disponível hoje. Tente novamente mais tarde.'
            };
        }

        const ultimacotacao = lista[lista.length - 1];
        const dataHora = new Date(ultimacotacao.dataHoraCotacao);

        return {
            success: true,
            compra: ultimacotacao.cotacaoCompra.toFixed(4),
            venda: ultimacotacao.cotacaoVenda.toFixed(4),
            dataHora: format(dataHora, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }),
            tipoBoletim: ultimacotacao.tipoBoletim,
            dataConsulta: format(hoje, "dd/MM/yyyy", { locale: ptBR })
        };

    } catch (error) {
        console.error('Erro ao consultar dólar:', error.message);
        return {
            success: false,
            message: 'Houve um erro ao consultar o dólar. Tente novamente mais tarde.'
        };
    }
}

