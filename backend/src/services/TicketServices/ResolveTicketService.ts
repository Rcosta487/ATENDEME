import AppError from "../../errors/AppError";
import Ticket from "../../models/Ticket";
import Whatsapp from "../../models/Whatsapp";
import Contact from "../../models/Contact";
import User from "../../models/User";
import CreateMessageSystemService from "../MessageServices/CreateMessageSystemService";
import SetTicketMessagesAsRead from "../../helpers/SetTicketMessagesAsRead";
import CreateLogTicketService from "./CreateLogTicketService";
import socketEmit from "../../helpers/socketEmit";
import { pupa } from "../../utils/pupa";
import { logger } from "../../utils/logger";

interface Request {
  ticketId: string | number;
  tenantId: string | number;
  userId: string | number;
}

interface Response {
  ticket: Ticket;
  messageSent: boolean;
}

const ResolveTicketService = async ({
  ticketId,
  tenantId,
  userId
}: Request): Promise<Response> => {
  try {
    logger.info(`[RESOLVE_TICKET] Iniciando resolução do ticket ${ticketId}`);

    // Buscar o ticket com todos os relacionamentos necessários
    const ticket = await Ticket.findOne({
      where: { id: ticketId, tenantId },
      include: [
        {
          model: Contact,
          as: "contact",
          include: [
            "extraInfo",
            "tags",
            {
              association: "wallets",
              attributes: ["id", "name"]
            }
          ]
        },
        {
          model: User,
          as: "user",
          attributes: ["id", "name"]
        },
        {
          association: "whatsapp",
          attributes: ["id", "name", "farewellMessage"]
        }
      ]
    });

    if (!ticket) {
      throw new AppError("ERR_NO_TICKET_FOUND", 404);
    }

    // Verificar se o ticket já está fechado
    if (ticket.status === "closed") {
      throw new AppError("ERR_TICKET_ALREADY_CLOSED", 400);
    }

    // Marcar mensagens como lidas
    await SetTicketMessagesAsRead(ticket);

    let messageSent = false;

    // Verificar se há mensagem de despedida configurada
    if (ticket.whatsapp?.farewellMessage) {
      try {
        logger.info(`[RESOLVE_TICKET] Enviando mensagem de despedida para ticket ${ticketId}`);

        // Preparar o corpo da mensagem de despedida
        const body = pupa(ticket.whatsapp.farewellMessage, {
          protocol: ticket.protocol,
          name: ticket.contact.name
        });

        // Criar dados da mensagem
        const messageData = {
          msg: { 
            body, 
            fromMe: true, 
            read: true 
          },
          tenantId,
          ticket,
          userId,
          sendType: "bot",
          status: "pending",
          isTransfer: false,
          note: false
        };

        // Enviar mensagem de despedida
        await CreateMessageSystemService(messageData);

        // Aguardar um pouco para garantir que a mensagem foi enviada
        await new Promise(resolve => setTimeout(resolve, 1000));

        messageSent = true;
        logger.info(`[RESOLVE_TICKET] Mensagem de despedida enviada com sucesso para ticket ${ticketId}`);

      } catch (error) {
        logger.error(`[RESOLVE_TICKET] Erro ao enviar mensagem de despedida: ${error.message}`);
        // Não interromper o fluxo se falhar ao enviar a mensagem
        // O ticket ainda será fechado
      }
    } else {
      logger.info(`[RESOLVE_TICKET] Nenhuma mensagem de despedida configurada para ticket ${ticketId}`);
    }

    // Agora fechar o ticket
    logger.info(`[RESOLVE_TICKET] Fechando ticket ${ticketId}`);

    await ticket.update({
      status: "closed",
      closedAt: new Date().getTime(),
      isFarewellMessage: messageSent
    });

    // Logar o encerramento do ticket
    await CreateLogTicketService({
      userId,
      ticketId,
      type: "closed"
    });

    // Recarregar o ticket para obter os dados atualizados
    await ticket.reload();

    // Emitir evento de atualização via socket
    socketEmit({
      tenantId,
      type: "ticket:update",
      payload: ticket
    });

    logger.info(`[RESOLVE_TICKET] Ticket ${ticketId} fechado com sucesso`);

    return {
      ticket,
      messageSent
    };

  } catch (error) {
    logger.error(`[RESOLVE_TICKET] Erro ao resolver ticket ${ticketId}: ${error.message}`);
    throw error;
  }
};

export default ResolveTicketService;
