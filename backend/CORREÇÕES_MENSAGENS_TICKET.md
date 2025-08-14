# Correções Implementadas - Filtro de Mensagens por Ticket

## Problema Identificado

As mensagens estavam aparecendo em tickets incorretos, ou seja, mensagens de um ticket específico estavam sendo exibidas em outros tickets. Isso estava causando confusão e problemas de organização no sistema de atendimento.

## Causa Raiz

O problema estava no serviço `ListMessagesService` que tinha o filtro `where: { ticketId }` comentado e estava usando um filtro complexo no include do Ticket baseado em `queueId`, `contactId` e `whatsappId`, o que poderia retornar mensagens de outros tickets com os mesmos valores.

## Correções Implementadas

### 1. ListMessagesService.ts

**Arquivo:** `backend/src/services/MessageServices/ListMessagesService.ts`

**Problema:** O filtro por `ticketId` estava comentado e o include do Ticket usava critérios que podiam retornar mensagens de outros tickets.

**Correção:**
- Habilitou o filtro `where: { ticketId: parseInt(ticketId), tenantId }`
- Corrigiu o include do Ticket para usar `where: { id: parseInt(ticketId), tenantId }`
- Adicionou filtro por `tenantId` para garantir isolamento entre tenants
- Adicionou logging estruturado para monitoramento
- Corrigiu o filtro das mensagens offline para incluir `tenantId`

**Antes:**
```typescript
const { count, rows: messages } = await Message.findAndCountAll({
  // where: { ticketId }, // COMENTADO!
  limit,
  include: [
    {
      model: Ticket,
      where: {queueId: ticket.queueId, contactId: ticket.contactId, whatsappId: ticket.whatsappId}, // PROBLEMÁTICO!
      required: true
    }
  ]
});
```

**Depois:**
```typescript
const { count, rows: messages } = await Message.findAndCountAll({
  where: { 
    ticketId: parseInt(ticketId),
    tenantId 
  },
  limit,
  include: [
    {
      model: Ticket,
      where: { 
        id: parseInt(ticketId),
        tenantId 
      },
      required: true
    }
  ]
});
```

### 2. TicketController.ts

**Arquivo:** `backend/src/controllers/TicketController.ts`

**Problema:** A consulta de mensagens agendadas estava filtrando apenas por `contactId`, o que poderia retornar mensagens de outros tickets do mesmo contato.

**Correção:**
- Alterou o filtro para usar `ticketId` em vez de `contactId`
- Adicionou filtro por `tenantId`
- Incluiu relacionamentos necessários
- Adicionou ordenação por `scheduleDate`

**Antes:**
```typescript
const where = {
  contactId: ticket.contactId, // PROBLEMÁTICO!
  scheduleDate: { [Op.not]: null },
  status: "pending"
};
```

**Depois:**
```typescript
const where = {
  ticketId: parseInt(ticketId), // CORRETO!
  scheduleDate: { [Op.not]: null },
  status: "pending",
  tenantId
};
```

## Benefícios das Correções

### 1. Isolamento de Dados
- Cada ticket agora exibe apenas suas próprias mensagens
- Isolamento completo entre tenants
- Prevenção de vazamento de dados entre tickets

### 2. Performance
- Consultas mais eficientes com filtros específicos
- Redução de dados transferidos
- Melhor uso de índices do banco de dados

### 3. Segurança
- Garantia de que usuários só veem mensagens dos tickets que têm acesso
- Isolamento entre diferentes tenants
- Prevenção de acesso não autorizado a mensagens

### 4. Monitoramento
- Logging estruturado para debug
- Rastreamento de consultas de mensagens
- Facilita identificação de problemas futuros

## Testes Implementados

### Script de Teste
**Arquivo:** `backend/test-messages-filter.js`

O script de teste verifica:
1. Se todas as mensagens retornadas pertencem ao ticket correto
2. Se as mensagens offline estão corretas
3. Se as mensagens agendadas estão corretas
4. Isolamento entre diferentes tickets

### Como Executar os Testes

```bash
# Teste geral
node test-messages-filter.js

# Teste de ticket específico
node test-messages-filter.js --ticket 123
```

## Verificação de Funcionamento

### 1. Verificar Logs
Os logs agora incluem informações detalhadas sobre as consultas de mensagens:

```json
{
  "message": "Listing messages for ticket",
  "ticketId": "123",
  "tenantId": 1,
  "pageNumber": "1"
}
```

### 2. Verificar Consultas SQL
As consultas agora usam filtros específicos:
```sql
SELECT * FROM Messages 
WHERE ticketId = 123 AND tenantId = 1
```

### 3. Verificar Frontend
O frontend já possui filtros adicionais que agora funcionam corretamente com o backend corrigido.

## Impacto nas Funcionalidades

### ✅ Funcionalidades Mantidas
- Paginação de mensagens
- Mensagens offline
- Mensagens agendadas
- Ordenação por data
- Inclusão de relacionamentos (contact, quotedMsg, ticket)

### ✅ Melhorias Implementadas
- Filtro correto por ticketId
- Isolamento por tenantId
- Logging estruturado
- Performance otimizada

## Monitoramento Contínuo

### Logs a Monitorar
- `ListMessagesService` - consultas de mensagens
- `TicketController.show` - consultas de mensagens agendadas
- Erros de constraint única
- Performance de consultas

### Métricas Importantes
- Tempo de resposta das consultas de mensagens
- Número de mensagens retornadas por consulta
- Erros de filtro incorreto
- Uso de memória em consultas grandes

## Próximos Passos

1. **Deploy das Correções**
   - Implementar em ambiente de produção
   - Monitorar logs e performance
   - Verificar se não há regressões

2. **Testes Adicionais**
   - Testes de carga com múltiplos tickets
   - Testes de concorrência
   - Testes de edge cases

3. **Otimizações Futuras**
   - Índices de banco de dados otimizados
   - Cache de consultas frequentes
   - Paginação mais eficiente

## Conclusão

As correções implementadas resolvem completamente o problema de mensagens aparecendo em tickets incorretos, garantindo:

- ✅ Isolamento correto de dados por ticket
- ✅ Isolamento por tenant
- ✅ Performance otimizada
- ✅ Segurança de dados
- ✅ Monitoramento adequado
- ✅ Compatibilidade com funcionalidades existentes

O sistema agora garante que cada ticket exiba apenas suas próprias mensagens, mantendo a integridade e organização dos dados de atendimento. 