import { AtualizarStatusTicket, ResolverTicket } from 'src/service/tickets'
const userId = +localStorage.getItem('userId')

export default {
  methods: {
    iniciarAtendimento (ticket) {
      this.loading = true
      AtualizarStatusTicket(ticket.id, 'open', userId)
        .then(res => {
          this.loading = false
          this.$q.notify({
            message: `Atendimento Iniciado || ${ticket.name} - Ticket: ${ticket.id}`,
            type: 'positive',
            progress: true,
            position: 'top',
            actions: [{
              icon: 'close',
              round: true,
              color: 'white'
            }]
          })
          this.$store.commit('TICKET_FOCADO', {})
          this.$store.commit('SET_HAS_MORE', true)
          this.$store.dispatch('AbrirChatMensagens', ticket)
        })
        .catch(error => {
          this.loading = false
          console.error(error)
          this.$notificarErro('Não foi possível atualizar o status', error)
        })
    },
    espiarAtendimento (ticket) {
      this.loading = true
      AtualizarStatusTicket(ticket.id, 'pending')
        .then(res => {
          this.loading = false
          this.$q.notify({
            message: `Espiando || ${ticket.name} - Ticket: ${ticket.id}`,
            type: 'positive',
            progress: true,
            position: 'top',
            actions: [{
              icon: 'close',
              round: true,
              color: 'white'
            }]
          })
          this.$store.commit('TICKET_FOCADO', {})
          this.$store.commit('SET_HAS_MORE', true)
          this.$store.dispatch('AbrirChatMensagens', ticket)
        })
        .catch(error => {
          this.loading = false
          console.error(error)
          this.$notificarErro('Não foi possível atualizar o status', error)
        })
    },
    atualizarStatusTicket (status) {
      const contatoName = this.ticketFocado.contact.name || ''
      const ticketId = this.ticketFocado.id
      const title = {
        open: 'Atenidmento será iniciado, ok?',
        pending: 'Retornar à fila?',
        closed: 'Encerrar o atendimento?'
      }
      const toast = {
        open: 'Atenidmento iniciado!',
        pending: 'Retornado à fila!',
        closed: 'Atendimento encerrado!'
      }

      this.$q.dialog({
        title: title[status],
        message: `Cliente: ${contatoName} || Ticket: ${ticketId}`,
        cancel: {
          label: 'Não',
          color: 'negative',
          push: true
        },
        ok: {
          label: 'Sim',
          color: 'primary',
          push: true
        },
        persistent: true
      }).onOk(() => {
        this.loading = true
        
        // Se for resolver (closed), usar o novo serviço
        if (status === 'closed') {
          ResolverTicket(ticketId)
            .then(res => {
              this.loading = false
              this.$q.notify({
                message: `${toast[status]} || ${contatoName} (Ticket ${ticketId})`,
                type: 'positive',
                progress: true,
                actions: [{
                  icon: 'close',
                  round: true,
                  color: 'white'
                }]
              })
              this.$store.commit('TICKET_FOCADO', {})
              this.$router.push({ name: 'chat-empty' })
            })
            .catch(error => {
              this.loading = false
              console.error(error)
              let errorMsg = 'Não foi possível resolver o ticket.'
              if (error && error.response?.data?.error) {
                errorMsg = error.response.data.error
              }
              this.$notificarErro(errorMsg, error)
            })
        } else {
          // Para outros status, usar o serviço antigo
          AtualizarStatusTicket(ticketId, status, userId)
            .then(res => {
              this.loading = false
              this.$q.notify({
                message: `${toast[status]} || ${contatoName} (Ticket ${ticketId})`,
                type: 'positive',
                progress: true,
                actions: [{
                  icon: 'close',
                  round: true,
                  color: 'white'
                }]
              })
              this.$store.commit('TICKET_FOCADO', {})
              if (status !== 'open') this.$router.push({ name: 'chat-empty' })
            })
            .catch(error => {
              this.loading = false
              console.error(error)
              let errorMsg = 'Não foi possível atualizar o status do ticket.'
              if (error && error.error) {
                try {
                  // Tenta fazer parse do JSON retornado no campo error
                  const parsed = JSON.parse(error.error)
                  if (parsed && parsed.status) {
                    errorMsg = `Conflito: O ticket está em status "${parsed.status}". Atualize a tela para ver o estado mais recente.`
                  }
                } catch (e) {
                  // Se não for JSON, mostra a string mesmo
                  errorMsg = error.error
                }
              }
              this.$notificarErro(errorMsg, error)
            })
        }
      })
    }
  }
}
