import { io } from 'socket.io-client'

let socket = null

export const socketIO = () => {
  // Forçar explicitamente a URL base correta
  const socketUrl = 'https://gestao.crcrj.org.br' // Domínio fixo, sem /atendeme, sem /api

  // DEBUG: logar a URL final
  console.log('[SOCKET] URL FINAL:', socketUrl)

  const token = localStorage.getItem('token')

  if (!token) {
    console.warn('[SOCKET] Tentativa de criar socket sem token. Conexão não será estabelecida.')
    return null
  }

  // Se já existe um socket, retornar o existente
  if (socket && socket.connected) {
    console.log('[SOCKET] Socket já existe e está conectado')
    return socket
  }

  // Criar nova conexão
  socket = io(socketUrl, {
    path: '/atendeme/socket.io/',
    transports: ['websocket'],
    reconnection: true,
    autoConnect: true,
    auth: {
      token
    }
  })

  // Configurar eventos de conexão
  socket.on('connect', () => {
    console.log('[SOCKET] Conectado com sucesso')
  })

  socket.on('disconnect', (reason) => {
    console.log('[SOCKET] Desconectado:', reason)
  })

  socket.on('connect_error', (error) => {
    console.error('[SOCKET] Erro de conexão:', error)
  })

  return socket
}

// Função para desconectar o socket
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
    console.log('[SOCKET] Socket desconectado')
  }
}

// Função para obter o socket atual
export const getCurrentSocket = () => {
  return socket
}

// Função para verificar se o socket está conectado
export const isSocketConnected = () => {
  return socket && socket.connected
}

// Todas as referências a 'socket' global removidas. Use apenas socketIO() nos módulos que precisarem.
