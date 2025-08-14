import socketManager from 'src/utils/socketManager'

export default async ({ store }) => {
  // Aguardar um pouco para garantir que o store esteja inicializado
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  try {
    // Inicializar o socket manager com o store
    socketManager.init(store)
    console.log('[BOOT] Socket manager inicializado com sucesso')
  } catch (error) {
    console.error('[BOOT] Erro ao inicializar socket manager:', error)
  }
}
