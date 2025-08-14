# Eventos de WebSocket Emitidos pelo Backend

## Resumo Executivo

Este documento lista todos os eventos de WebSocket emitidos pelo backend da aplicação, organizados por categoria e funcionalidade. É essencial para garantir que o frontend esteja escutando todos os eventos necessários para funcionamento em tempo real.

## Categorias de Eventos

### 1. Eventos de Mensagem (Chat)

#### Via `socketEmit` Helper
- **`chat:create`** - Nova mensagem criada
- **`chat:update`** - Mensagem atualizada
- **`chat:delete`** - Mensagem deletada
- **`chat:ack`** - Confirmação de leitura/entrega de mensagem

#### Via `io.emit` Direto
- **`${tenantId}-appMessage`** - Mensagens offline (CreateMessageOfflineService)
- **`tenant:${tenantId}:appMessage`** - Edição e exclusão de mensagens

### 2. Eventos de Ticket

#### Via `socketEmit` Helper
- **`ticket:update`** - Ticket atualizado
- **`ticket:create`** - Ticket criado

#### Via `io.emit` Direto
- **`${tenantId}:ticket`** - Criação, atualização e exclusão de tickets
- **`${tenantId}:${ticket.status}`** - Eventos específicos por status

### 3. Eventos de Contato

#### Via `socketEmit` Helper
- **`contact:update`** - Contato criado/atualizado
- **`contact:delete`** - Contato deletado

### 4. Eventos de Usuário

#### Via `io.emit` Direto
- **`${tenantId}:user`** - Criação, atualização e exclusão de usuários
- **`${tenantId}:users`** - Login/logout de usuários
- **`updateUsers`** - Lista de usuários online atualizada

### 5. Eventos de WhatsApp

#### Via `io.emit` Direto
- **`${tenantId}:whatsappSession`** - Status da sessão do WhatsApp
  - `action: "update"` - Status atualizado
  - `action: "readySession"` - Sessão pronta
  - `action: "qrcode"` - QR Code gerado
  - `action: "disconnected"` - Sessão desconectada
- **`${tenantId}:change_battery`** - Mudança na bateria do dispositivo

### 6. Eventos de Notificação

#### Via `socketEmit` Helper
- **`notification:new`** - Nova notificação

#### Via `io.emit` Direto
- **`${tenantId}:notification`** - Notificações gerais
- **`${tenantId}:settings`** - Configurações atualizadas

## Detalhamento por Arquivo

### `backend/src/helpers/socketEmit.ts`
```typescript
type Events =
  | "chat:create"
  | "chat:delete"
  | "chat:update"
  | "chat:ack"
  | "ticket:update"
  | "ticket:create"
  | "contact:update"
  | "contact:delete"
  | "notification:new";
```

**Canais de Emissão:**
- `chat:*` → `${tenantId}:ticketList`
- `contact:*` → `${tenantId}:contactList`
- `notification:*` → `${tenantId}:notificationList`
- `ticket:*` → `${tenantId}:ticketList`

### `backend/src/controllers/TicketController.ts`
- **Criação**: `${tenantId}:ticket` com `action: "create"`
- **Atualização**: `${tenantId}:ticket` com `action: "update"`
- **Exclusão**: `${tenantId}:ticket` com `action: "delete"`

### `backend/src/controllers/UserController.ts`
- **Criação**: `${tenantId}:user` com `action: "create"`
- **Atualização**: `${tenantId}:user` com `action: "update"`
- **Exclusão**: `${tenantId}:user` com `action: "delete"`

### `backend/src/controllers/SessionController.ts`
- **Login**: `${tenantId}:users` com `action: "update"`
- **Logout**: `${tenantId}:users` com `action: "update"`

### `backend/src/controllers/AdminController.ts`
- **Usuário**: `${tenantId}:user` com `action: "update"`
- **Configurações**: `${tenantId}:settings` com `action: "update"`

### `backend/src/libs/wbot.ts`
- **QR Code**: `${tenantId}:whatsappSession` com `action: "update"`
- **Autenticação**: `${tenantId}:whatsappSession` com `action: "update"`
- **Pronto**: `${tenantId}:whatsappSession` com `action: "readySession"`

### `backend/src/services/WbotServices/wbotMonitor.ts`
- **Mudança de Estado**: `${tenantId}:whatsappSession` com `action: "update"`
- **Bateria**: `${tenantId}:change_battery` com `action: "update"`
- **Desconexão**: `${tenantId}:whatsappSession` com `action: "update"`
- **Erro**: `${tenantId}:whatsappSession` com `action: "update"`

### `backend/src/services/MessageServices/CreateMessageOfflineService.ts`
- **Mensagem Offline**: `${tenantId}-appMessage` com `action: "create"`

### `backend/src/services/WbotServices/EditWhatsAppMessage.ts`
- **Edição**: `tenant:${tenantId}:appMessage` com `action: "update"`

### `backend/src/services/WbotServices/DeleteWhatsAppMessage.ts`
- **Exclusão**: `tenant:${tenantId}:appMessage` com `action: "update"`

### `backend/src/services/ContactServices/*`
- **Criação/Atualização**: `contact:update` via socketEmit
- **Exclusão**: `contact:delete` via socketEmit

### `backend/src/helpers/SetTicketMessagesAsRead.ts`
- **Mensagens Lidas**: `ticket:update` via socketEmit

## Estrutura dos Eventos

### Formato Padrão via socketEmit
```typescript
{
  type: "event:action",
  payload: data
}
```

### Formato via io.emit Direto
```typescript
{
  action: "action_type",
  data: payload
}
```

## Canais de Socket

### Canais por Tenant
- **`${tenantId}:ticketList`** - Lista de tickets
- **`${tenantId}:contactList`** - Lista de contatos
- **`${tenantId}:notificationList`** - Lista de notificações
- **`${tenantId}:${status}`** - Tickets por status (open, pending, closed)
- **`${tenantId}:${ticketId}`** - Ticket específico
- **`${tenantId}:notification`** - Notificações gerais

### Canais Específicos
- **`tenant:${tenantId}:${ticketId}`** - Mensagens de ticket específico
- **`${tenantId}-${ticketId}`** - Mensagens offline de ticket específico

## Eventos Especiais

### Eventos de Sistema
- **`tokenInvalid:${socketId}`** - Token inválido
- **`joinSuccessfully`** - Conexão bem-sucedida
- **`updateUsers`** - Lista de usuários atualizada

### Eventos de WhatsApp
- **`whatsappSession`** - Status da sessão
- **`change_battery`** - Mudança na bateria
- **`appMessage`** - Mensagens da aplicação

## Recomendações para Frontend

### 1. Escutar Todos os Eventos Principais
```javascript
// Eventos de mensagem
socket.on('chat:create', handleMessageCreate)
socket.on('chat:update', handleMessageUpdate)
socket.on('chat:delete', handleMessageDelete)
socket.on('chat:ack', handleMessageAck)

// Eventos de ticket
socket.on('ticket:update', handleTicketUpdate)
socket.on('ticket:create', handleTicketCreate)

// Eventos de contato
socket.on('contact:update', handleContactUpdate)
socket.on('contact:delete', handleContactDelete)

// Eventos de usuário
socket.on('user', handleUserUpdate)
socket.on('users', handleUsersUpdate)

// Eventos de WhatsApp
socket.on('whatsappSession', handleWhatsAppSession)
socket.on('change_battery', handleBatteryChange)
```

### 2. Entrar nos Canais Necessários
```javascript
// Canal de tickets
socket.emit(`${tenantId}:joinTickets`, status)

// Canal de notificações
socket.emit(`${tenantId}:joinNotification`)

// Canal de chat específico
socket.emit(`${tenantId}:joinChatBox`, ticketId)
```

### 3. Tratar Diferentes Formatos
```javascript
// Eventos via socketEmit
socket.on('ticketList', (data) => {
  const { type, payload } = data
  switch(type) {
    case 'ticket:update':
      handleTicketUpdate(payload)
      break
    case 'ticket:create':
      handleTicketCreate(payload)
      break
  }
})

// Eventos diretos
socket.on(`${tenantId}:ticket`, (data) => {
  const { action, ticket } = data
  switch(action) {
    case 'create':
      handleTicketCreate(ticket)
      break
    case 'update':
      handleTicketUpdate(ticket)
      break
    case 'delete':
      handleTicketDelete(ticket)
      break
  }
})
```

## Verificação de Implementação

### ✅ Eventos Implementados no Frontend
- [x] `chat:ack` - Status de mensagens
- [x] `chat:create` - Nova mensagem
- [x] `chat:update` - Mensagem atualizada
- [x] `chat:delete` - Mensagem deletada
- [x] `ticket:update` - Ticket atualizado
- [x] `updateUsers` - Usuários online

### ❌ Eventos Pendentes de Implementação
- [ ] `ticket:create` - Criação de ticket
- [ ] `contact:update` - Atualização de contato
- [ ] `contact:delete` - Exclusão de contato
- [ ] `notification:new` - Nova notificação
- [ ] `whatsappSession` - Status do WhatsApp
- [ ] `change_battery` - Bateria do dispositivo
- [ ] `user` - Atualizações de usuário
- [ ] `users` - Login/logout de usuários
- [ ] `settings` - Configurações atualizadas

## Próximos Passos

1. **Implementar eventos pendentes** no frontend
2. **Testar todos os eventos** para garantir funcionamento
3. **Adicionar logs** para debug de eventos
4. **Implementar fallbacks** para eventos críticos
5. **Criar testes automatizados** para o sistema de socket
