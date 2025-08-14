const axios = require('axios');

// Configurações do teste
const BASE_URL = 'http://localhost:8080';
const TENANT_ID = 1; // Ajuste conforme necessário
const USER_TOKEN = 'seu_token_aqui'; // Ajuste conforme necessário

// Função para testar o filtro de mensagens
async function testMessageFilter() {
  try {
    console.log('🧪 Iniciando teste de filtro de mensagens...\n');

    // 1. Buscar tickets disponíveis
    console.log('1. Buscando tickets disponíveis...');
    const ticketsResponse = await axios.get(`${BASE_URL}/tickets`, {
      headers: {
        'Authorization': `Bearer ${USER_TOKEN}`,
        'tenantId': TENANT_ID
      },
      params: {
        pageNumber: '1',
        status: ['open', 'pending'],
        showAll: 'true'
      }
    });

    if (!ticketsResponse.data.tickets || ticketsResponse.data.tickets.length === 0) {
      console.log('❌ Nenhum ticket encontrado para teste');
      return;
    }

    const tickets = ticketsResponse.data.tickets;
    console.log(`✅ Encontrados ${tickets.length} tickets\n`);

    // 2. Testar cada ticket
    for (let i = 0; i < Math.min(3, tickets.length); i++) {
      const ticket = tickets[i];
      console.log(`2. Testando ticket ID: ${ticket.id} (${ticket.contact?.name || 'Sem nome'})`);

      // Buscar mensagens do ticket
      const messagesResponse = await axios.get(`${BASE_URL}/messages/${ticket.id}`, {
        headers: {
          'Authorization': `Bearer ${USER_TOKEN}`,
          'tenantId': TENANT_ID
        },
        params: {
          pageNumber: '1'
        }
      });

      const { messages, messagesOffLine, count } = messagesResponse.data;

      console.log(`   - Total de mensagens: ${count}`);
      console.log(`   - Mensagens retornadas: ${messages.length}`);
      console.log(`   - Mensagens offline: ${messagesOffLine.length}`);

      // Verificar se todas as mensagens pertencem ao ticket correto
      const invalidMessages = messages.filter(msg => msg.ticketId !== ticket.id);
      const invalidOfflineMessages = messagesOffLine.filter(msg => msg.ticketId !== ticket.id);

      if (invalidMessages.length > 0) {
        console.log(`   ❌ ERRO: ${invalidMessages.length} mensagens não pertencem ao ticket ${ticket.id}`);
        console.log(`      Mensagens incorretas:`, invalidMessages.map(m => ({ id: m.id, ticketId: m.ticketId, body: m.body.substring(0, 50) })));
      } else {
        console.log(`   ✅ Todas as ${messages.length} mensagens pertencem ao ticket correto`);
      }

      if (invalidOfflineMessages.length > 0) {
        console.log(`   ❌ ERRO: ${invalidOfflineMessages.length} mensagens offline não pertencem ao ticket ${ticket.id}`);
      } else {
        console.log(`   ✅ Todas as ${messagesOffLine.length} mensagens offline pertencem ao ticket correto`);
      }

      console.log('');
    }

    // 3. Testar mensagens agendadas
    console.log('3. Testando mensagens agendadas...');
    const firstTicket = tickets[0];
    const ticketDetailResponse = await axios.get(`${BASE_URL}/tickets/${firstTicket.id}`, {
      headers: {
        'Authorization': `Bearer ${USER_TOKEN}`,
        'tenantId': TENANT_ID
      }
    });

    const scheduledMessages = ticketDetailResponse.data.scheduledMessages || [];
    console.log(`   - Mensagens agendadas encontradas: ${scheduledMessages.length}`);

    const invalidScheduledMessages = scheduledMessages.filter(msg => msg.ticketId !== firstTicket.id);
    if (invalidScheduledMessages.length > 0) {
      console.log(`   ❌ ERRO: ${invalidScheduledMessages.length} mensagens agendadas não pertencem ao ticket ${firstTicket.id}`);
    } else {
      console.log(`   ✅ Todas as mensagens agendadas pertencem ao ticket correto`);
    }

    console.log('\n🎉 Teste concluído!');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error.response?.data || error.message);
  }
}

// Função para testar com dados específicos
async function testSpecificTicket(ticketId) {
  try {
    console.log(`🧪 Testando ticket específico ID: ${ticketId}\n`);

    const messagesResponse = await axios.get(`${BASE_URL}/messages/${ticketId}`, {
      headers: {
        'Authorization': `Bearer ${USER_TOKEN}`,
        'tenantId': TENANT_ID
      },
      params: {
        pageNumber: '1'
      }
    });

    const { messages, messagesOffLine, count } = messagesResponse.data;

    console.log(`Total de mensagens no banco: ${count}`);
    console.log(`Mensagens retornadas: ${messages.length}`);
    console.log(`Mensagens offline: ${messagesOffLine.length}`);

    // Verificar ticketId de cada mensagem
    console.log('\nVerificando ticketId das mensagens:');
    messages.forEach((msg, index) => {
      const status = msg.ticketId === parseInt(ticketId) ? '✅' : '❌';
      console.log(`${status} Mensagem ${index + 1}: ticketId=${msg.ticketId}, esperado=${ticketId}, body="${msg.body.substring(0, 30)}..."`);
    });

    console.log('\nVerificando ticketId das mensagens offline:');
    messagesOffLine.forEach((msg, index) => {
      const status = msg.ticketId === parseInt(ticketId) ? '✅' : '❌';
      console.log(`${status} Offline ${index + 1}: ticketId=${msg.ticketId}, esperado=${ticketId}, body="${msg.body.substring(0, 30)}..."`);
    });

  } catch (error) {
    console.error('❌ Erro:', error.response?.data || error.message);
  }
}

// Executar testes
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length > 0 && args[0] === '--ticket') {
    const ticketId = args[1];
    if (ticketId) {
      testSpecificTicket(ticketId);
    } else {
      console.log('❌ Por favor, forneça um ticketId: node test-messages-filter.js --ticket <ticketId>');
    }
  } else {
    testMessageFilter();
  }
}

module.exports = { testMessageFilter, testSpecificTicket }; 