import { socketIO, getCurrentSocket } from './socket'

class SocketManager {
  constructor() {
    this.socket = null
    this.store = null
    this.isInitialized = false
  }

  // Inicializar o gerenciador de socket
  init(store) {
    if (this.isInitialized) {
      console.log('[SOCKET MANAGER] Já inicializado')
      return
    }

    this.store = store
    this.socket = socketIO()
    
    if (!this.socket) {
      console.error('[SOCKET MANAGER] Falha ao criar socket')
      return
    }

    this.setupEventListeners()
    this.isInitialized = true
    console.log('[SOCKET MANAGER] Inicializado com sucesso')
  }

  // Configurar os listeners de eventos
  setupEventListeners() {
    if (!this.socket) return

    // ===== EVENTOS DE MENSAGEM (via socketEmit) =====
    
    // Evento de confirmação de leitura de mensagem (ack)
    this.socket.on('chat:ack', (message) => {
      console.log('[SOCKET MANAGER] Recebido chat:ack:', message)
      this.handleMessageAck(message)
    })

    // Evento de criação de nova mensagem
    this.socket.on('chat:create', (message) => {
      console.log('[SOCKET MANAGER] Recebido chat:create:', message)
      this.handleMessageCreate(message)
    })

    // Evento de atualização de mensagem
    this.socket.on('chat:update', (message) => {
      console.log('[SOCKET MANAGER] Recebido chat:update:', message)
      this.handleMessageUpdate(message)
    })

    // Evento de exclusão de mensagem
    this.socket.on('chat:delete', (message) => {
      console.log('[SOCKET MANAGER] Recebido chat:delete:', message)
      this.handleMessageDelete(message)
    })

    // ===== EVENTOS DE TICKET (via socketEmit) =====
    
    // Evento de atualização de status de ticket
    this.socket.on('ticket:update', (ticket) => {
      console.log('[SOCKET MANAGER] Recebido ticket:update:', ticket)
      this.handleTicketUpdate(ticket)
    })

    // Evento de criação de ticket
    this.socket.on('ticket:create', (ticket) => {
      console.log('[SOCKET MANAGER] Recebido ticket:create:', ticket)
      this.handleTicketCreate(ticket)
    })

    // ===== EVENTOS DE CONTATO (via socketEmit) =====
    
    // Evento de atualização de contato
    this.socket.on('contact:update', (contact) => {
      console.log('[SOCKET MANAGER] Recebido contact:update:', contact)
      this.handleContactUpdate(contact)
    })

    // Evento de exclusão de contato
    this.socket.on('contact:delete', (contact) => {
      console.log('[SOCKET MANAGER] Recebido contact:delete:', contact)
      this.handleContactDelete(contact)
    })

    // ===== EVENTOS DE NOTIFICAÇÃO (via socketEmit) =====
    
    // Evento de nova notificação
    this.socket.on('notification:new', (data) => {
      console.log('[SOCKET MANAGER] Recebido notification:new:', data)
      this.handleNotificationNew(data)
    })

    // ===== EVENTOS DE TICKET (via io.emit direto) =====
    
    // Eventos de ticket por tenant
    this.socket.on(`${this.getTenantId()}:ticket`, (data) => {
      console.log('[SOCKET MANAGER] Recebido ticket event:', data)
      this.handleTicketEvent(data)
    })

    // ===== EVENTOS DE USUÁRIO (via io.emit direto) =====
    
    // Eventos de usuário por tenant
    this.socket.on(`${this.getTenantId()}:user`, (data) => {
      console.log('[SOCKET MANAGER] Recebido user event:', data)
      this.handleUserEvent(data)
    })

    // Eventos de usuários por tenant (login/logout)
    this.socket.on(`${this.getTenantId()}:users`, (data) => {
      console.log('[SOCKET MANAGER] Recebido users event:', data)
      this.handleUsersEvent(data)
    })

    // Evento de usuários online
    this.socket.on('updateUsers', (users) => {
      console.log('[SOCKET MANAGER] Recebido updateUsers:', users)
      this.handleUsersUpdate(users)
    })

    // ===== EVENTOS DE WHATSAPP (via io.emit direto) =====
    
    // Eventos de sessão do WhatsApp
    this.socket.on(`${this.getTenantId()}:whatsappSession`, (data) => {
      console.log('[SOCKET MANAGER] Recebido whatsappSession:', data)
      this.handleWhatsAppSession(data)
    })

    // Eventos de bateria do WhatsApp
    this.socket.on(`${this.getTenantId()}:change_battery`, (data) => {
      console.log('[SOCKET MANAGER] Recebido change_battery:', data)
      this.handleBatteryChange(data)
    })

    // ===== EVENTOS DE CONFIGURAÇÕES (via io.emit direto) =====
    
    // Eventos de configurações por tenant
    this.socket.on(`${this.getTenantId()}:settings`, (data) => {
      console.log('[SOCKET MANAGER] Recebido settings event:', data)
      this.handleSettingsEvent(data)
    })

    // ===== EVENTOS DE MENSAGENS OFFLINE (via io.emit direto) =====
    
    // Eventos de mensagens offline
    this.socket.on(`${this.getTenantId()}-appMessage`, (data) => {
      console.log('[SOCKET MANAGER] Recebido appMessage:', data)
      this.handleAppMessage(data)
    })

    // ===== EVENTOS DE MENSAGENS WHATSAPP (via io.emit direto) =====
    
    // Eventos de mensagens do WhatsApp (edição/exclusão)
    this.socket.on(`tenant:${this.getTenantId()}:appMessage`, (data) => {
      console.log('[SOCKET MANAGER] Recebido tenant appMessage:', data)
      this.handleTenantAppMessage(data)
    })

    // ===== EVENTOS DE SISTEMA =====
    
    // Evento de conexão bem-sucedida
    this.socket.on('joinSuccessfully', () => {
      console.log('[SOCKET MANAGER] Conexão estabelecida com sucesso')
    })

    // Evento de token inválido
    this.socket.on('tokenInvalid', () => {
      console.error('[SOCKET MANAGER] Token inválido, reconectando...')
      this.handleTokenInvalid()
    })
  }

  // Manipular confirmação de leitura de mensagem
  handleMessageAck(message) {
    if (!this.store) return

    try {
      // Atualizar o status da mensagem no store
      this.store.commit('UPDATE_MESSAGE_STATUS', message)
      
      // Log para debug
      console.log('[SOCKET MANAGER] Status da mensagem atualizado:', {
        messageId: message.id,
        ack: message.ack,
        status: message.status
      })
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao atualizar status da mensagem:', error)
    }
  }

  // Manipular criação de nova mensagem
  handleMessageCreate(message) {
    if (!this.store) return

    try {
      // Adicionar nova mensagem ao store
      this.store.commit('UPDATE_MESSAGES', message)
      
      console.log('[SOCKET MANAGER] Nova mensagem adicionada:', message.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao adicionar nova mensagem:', error)
    }
  }

  // Manipular atualização de mensagem
  handleMessageUpdate(message) {
    if (!this.store) return

    try {
      // Atualizar mensagem no store
      this.store.commit('UPDATE_MESSAGE', message)
      
      console.log('[SOCKET MANAGER] Mensagem atualizada:', message.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao atualizar mensagem:', error)
    }
  }

  // Manipular exclusão de mensagem
  handleMessageDelete(message) {
    if (!this.store) return

    try {
      // Marcar mensagem como deletada no store
      this.store.commit('UPDATE_MESSAGE', {
        ...message,
        isDeleted: true
      })
      
      console.log('[SOCKET MANAGER] Mensagem marcada como deletada:', message.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao marcar mensagem como deletada:', error)
    }
  }

  // Manipular atualização de ticket
  handleTicketUpdate(ticket) {
    if (!this.store) return

    try {
      // Atualizar ticket no store
      this.store.commit('UPDATE_TICKET', ticket)
      
      console.log('[SOCKET MANAGER] Ticket atualizado:', ticket.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao atualizar ticket:', error)
    }
  }

  // Manipular atualização de usuários
  handleUsersUpdate(users) {
    if (!this.store) return

    try {
      // Atualizar lista de usuários no store (se existir)
      if (this.store.commit && this.store.commit('UPDATE_USERS')) {
        this.store.commit('UPDATE_USERS', users)
      }
      
      console.log('[SOCKET MANAGER] Usuários atualizados:', users.length)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao atualizar usuários:', error)
    }
  }

  // Manipular criação de notificação
  handleNotificationCreate(data) {
    if (!this.store) return

    try {
      // Adicionar notificação ao store (se existir)
      if (this.store.commit && this.store.commit('ADD_NOTIFICATION')) {
        this.store.commit('ADD_NOTIFICATION', data)
      }
      
      console.log('[SOCKET MANAGER] Nova notificação:', data)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao adicionar notificação:', error)
    }
  },

  // ===== NOVOS MÉTODOS DE TRATAMENTO =====

  // Manipular criação de ticket
  handleTicketCreate(ticket) {
    if (!this.store) return

    try {
      // Adicionar ticket ao store (se existir)
      if (this.store.commit && this.store.commit('ADD_TICKET')) {
        this.store.commit('ADD_TICKET', ticket)
      }
      
      console.log('[SOCKET MANAGER] Novo ticket criado:', ticket.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao criar ticket:', error)
    }
  },

  // Manipular atualização de contato
  handleContactUpdate(contact) {
    if (!this.store) return

    try {
      // Atualizar contato no store (se existir)
      if (this.store.commit && this.store.commit('UPDATE_CONTACT')) {
        this.store.commit('UPDATE_CONTACT', contact)
      }
      
      console.log('[SOCKET MANAGER] Contato atualizado:', contact.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao atualizar contato:', error)
    }
  },

  // Manipular exclusão de contato
  handleContactDelete(contact) {
    if (!this.store) return

    try {
      // Remover contato do store (se existir)
      if (this.store.commit && this.store.commit('DELETE_CONTACT')) {
        this.store.commit('DELETE_CONTACT', contact.id)
      }
      
      console.log('[SOCKET MANAGER] Contato deletado:', contact.id)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao deletar contato:', error)
    }
  },

  // Manipular nova notificação
  handleNotificationNew(data) {
    if (!this.store) return

    try {
      // Adicionar notificação ao store (se existir)
      if (this.store.commit && this.store.commit('ADD_NOTIFICATION')) {
        this.store.commit('ADD_NOTIFICATION', data)
      }
      
      console.log('[SOCKET MANAGER] Nova notificação:', data)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao adicionar notificação:', error)
    }
  },

  // Manipular eventos de ticket (formato io.emit direto)
  handleTicketEvent(data) {
    if (!this.store) return

    try {
      const { action, ticket } = data
      
      switch (action) {
        case 'create':
          this.handleTicketCreate(ticket)
          break
        case 'update':
          this.handleTicketUpdate(ticket)
          break
        case 'delete':
          // Remover ticket do store (se existir)
          if (this.store.commit && this.store.commit('DELETE_TICKET')) {
            this.store.commit('DELETE_TICKET', ticket.id)
          }
          break
        default:
          console.log('[SOCKET MANAGER] Ação de ticket desconhecida:', action)
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar evento de ticket:', error)
    }
  },

  // Manipular eventos de usuário (formato io.emit direto)
  handleUserEvent(data) {
    if (!this.store) return

    try {
      const { action, user } = data
      
      switch (action) {
        case 'create':
          // Adicionar usuário ao store (se existir)
          if (this.store.commit && this.store.commit('ADD_USER')) {
            this.store.commit('ADD_USER', user)
          }
          break
        case 'update':
          // Atualizar usuário no store (se existir)
          if (this.store.commit && this.store.commit('UPDATE_USER')) {
            this.store.commit('UPDATE_USER', user)
          }
          break
        case 'delete':
          // Remover usuário do store (se existir)
          if (this.store.commit && this.store.commit('DELETE_USER')) {
            this.store.commit('DELETE_USER', user.userId)
          }
          break
        default:
          console.log('[SOCKET MANAGER] Ação de usuário desconhecida:', action)
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar evento de usuário:', error)
    }
  },

  // Manipular eventos de usuários (login/logout)
  handleUsersEvent(data) {
    if (!this.store) return

    try {
      const { action, data: userData } = data
      
      if (action === 'update') {
        // Atualizar status do usuário no store (se existir)
        if (this.store.commit && this.store.commit('UPDATE_USER_STATUS')) {
          this.store.commit('UPDATE_USER_STATUS', userData)
        }
      }
      
      console.log('[SOCKET MANAGER] Status de usuário atualizado:', userData)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar evento de usuários:', error)
    }
  },

  // Manipular eventos de sessão do WhatsApp
  handleWhatsAppSession(data) {
    if (!this.store) return

    try {
      const { action, session } = data
      
      // Atualizar status do WhatsApp no store (se existir)
      if (this.store.commit && this.store.commit('UPDATE_WHATSAPP_SESSION')) {
        this.store.commit('UPDATE_WHATSAPP_SESSION', { action, session })
      }
      
      console.log('[SOCKET MANAGER] Sessão WhatsApp atualizada:', { action, sessionId: session?.id })
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar sessão WhatsApp:', error)
    }
  },

  // Manipular eventos de bateria do WhatsApp
  handleBatteryChange(data) {
    if (!this.store) return

    try {
      const { action, batteryInfo } = data
      
      // Atualizar informações de bateria no store (se existir)
      if (this.store.commit && this.store.commit('UPDATE_WHATSAPP_BATTERY')) {
        this.store.commit('UPDATE_WHATSAPP_BATTERY', { action, batteryInfo })
      }
      
      console.log('[SOCKET MANAGER] Bateria WhatsApp atualizada:', batteryInfo)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar mudança de bateria:', error)
    }
  },

  // Manipular eventos de configurações
  handleSettingsEvent(data) {
    if (!this.store) return

    try {
      const { action, setting } = data
      
      if (action === 'update') {
        // Atualizar configuração no store (se existir)
        if (this.store.commit && this.store.commit('UPDATE_SETTING')) {
          this.store.commit('UPDATE_SETTING', setting)
        }
      }
      
      console.log('[SOCKET MANAGER] Configuração atualizada:', setting)
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar configuração:', error)
    }
  },

  // Manipular mensagens offline
  handleAppMessage(data) {
    if (!this.store) return

    try {
      const { action, message, ticket, contact } = data
      
      if (action === 'create') {
        // Adicionar mensagem offline ao store
        this.handleMessageCreate(message)
      }
      
      console.log('[SOCKET MANAGER] Mensagem offline processada:', { action, messageId: message?.id })
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar mensagem offline:', error)
    }
  },

  // Manipular mensagens do WhatsApp (edição/exclusão)
  handleTenantAppMessage(data) {
    if (!this.store) return

    try {
      const { action, message, contact } = data
      
      switch (action) {
        case 'update':
          this.handleMessageUpdate(message)
          break
        case 'delete':
          this.handleMessageDelete(message)
          break
        default:
          console.log('[SOCKET MANAGER] Ação de mensagem WhatsApp desconhecida:', action)
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar mensagem WhatsApp:', error)
    }
  },

  // Manipular token inválido
  handleTokenInvalid() {
    try {
      console.log('[SOCKET MANAGER] Tentando reconectar com novo token...')
      
      // Limpar token atual
      localStorage.removeItem('token')
      
      // Redirecionar para login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao processar token inválido:', error)
    }
  }

  // Entrar em uma sala de chat específica
  joinChatRoom(ticketId) {
    if (!this.socket || !this.socket.connected) return

    try {
      const tenantId = this.getTenantId()
      if (tenantId) {
        this.socket.emit(`${tenantId}:joinChatBox`, ticketId)
        console.log('[SOCKET MANAGER] Entrou na sala de chat:', ticketId)
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao entrar na sala de chat:', error)
    }
  }

  // Sair de uma sala de chat
  leaveChatRoom(ticketId) {
    if (!this.socket || !this.socket.connected) return

    try {
      const tenantId = this.getTenantId()
      if (tenantId) {
        this.socket.emit(`${tenantId}:leaveChatBox`, ticketId)
        console.log('[SOCKET MANAGER] Saiu da sala de chat:', ticketId)
      }
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao sair da sala de chat:', error)
    }
  }

  // Obter o tenant ID do usuário logado
  getTenantId() {
    try {
      const usuario = JSON.parse(localStorage.getItem('usuario'))
      return usuario?.tenantId
    } catch (error) {
      console.error('[SOCKET MANAGER] Erro ao obter tenant ID:', error)
      return null
    }
  }

  // Desconectar o socket
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.isInitialized = false
      console.log('[SOCKET MANAGER] Desconectado')
    }
  }

  // Verificar se está conectado
  isConnected() {
    return this.socket && this.socket.connected
  }
}

// Criar instância singleton
const socketManager = new SocketManager()

export default socketManager
