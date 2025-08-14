const whatsapp = {
  state: {
    whatsApps: []
  },
  mutations: {
    LOAD_WHATSAPPS (state, payload) {
      state.whatsApps = payload
    },
    UPDATE_WHATSAPPS (state, payload) {
      const whatsApp = payload
      let newWhats = [...state.whatsApps]
      const whatsAppIndex = newWhats.findIndex(s => s.id === whatsApp.id)
      if (whatsAppIndex !== -1) {
        newWhats[whatsAppIndex] = whatsApp
      } else {
        newWhats = [whatsApp, ...newWhats]
      }
      state.whatsApps = [...newWhats]
    },
    UPDATE_SESSION (state, payload) {
      const whatsApp = payload
      const whatsAppIndex = state.whatsApps.findIndex(s => s.id === whatsApp.id)
      if (whatsAppIndex !== -1) {
        // Atualize todos os campos relevantes, inclusive qrcode
        state.whatsApps[whatsAppIndex] = { ...state.whatsApps[whatsAppIndex], ...whatsApp }
      }
    },
    DELETE_WHATSAPPS (state, payload) {
      const whatsAppId = payload
      const whatsAppIndex = state.whatsApps.findIndex(s => s.id === whatsAppId)
      if (whatsAppIndex !== -1) {
        state.whatsApps.splice(whatsAppIndex, 1)
      }
      return state.whatsApps
    },
    RESET_WHATSAPPS (state) {
      state.whatsApps = []
    }
  }
}

export default whatsapp
