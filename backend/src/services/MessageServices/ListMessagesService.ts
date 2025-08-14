// import { Sequelize } from "sequelize-typescript";
import AppError from "../../errors/AppError";
import Message from "../../models/Message";
import MessagesOffLine from "../../models/MessageOffLine";
import Ticket from "../../models/Ticket";
import ShowTicketService from "../TicketServices/ShowTicketService";
import { logger } from "../../utils/logger";

interface Request {
  ticketId: string;
  tenantId: number | string;
  pageNumber?: string;
}

interface Response {
  messages: Message[];
  messagesOffLine: MessagesOffLine[];
  ticket: Ticket;
  count: number;
  hasMore: boolean;
}

const ListMessagesService = async ({
  pageNumber = "1",
  ticketId,
  tenantId
}: Request): Promise<Response> => {
  const ticket = await ShowTicketService({ id: ticketId, tenantId });

  if (!ticket) {
    throw new AppError("ERR_NO_TICKET_FOUND", 404);
  }

  logger.info({
    message: "Listing messages for ticket",
    ticketId,
    tenantId,
    pageNumber
  });

  const limit = 30;
  const offset = limit * (+pageNumber - 1);

  // Usar o filtro correto por ticketId para garantir que apenas mensagens deste ticket sejam retornadas
  const { count, rows: messages } = await Message.findAndCountAll({
    where: { 
      ticketId: parseInt(ticketId),
      tenantId 
    },
    limit,
    include: [
      "contact",
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      },
      {
        model: Ticket,
        where: { 
          id: parseInt(ticketId),
          tenantId 
        },
        required: true
      }
    ],
    offset,
    order: [["createdAt", "DESC"]]
  });

  let messagesOffLine: MessagesOffLine[] = [];
  if (+pageNumber === 1) {
    const { rows } = await MessagesOffLine.findAndCountAll({
      where: { 
        ticketId: parseInt(ticketId),
        tenantId 
      },
      include: [
        "contact",
        {
          model: Message,
          as: "quotedMsg",
          include: ["contact"]
        }
      ],
      order: [["createdAt", "DESC"]]
    });
    messagesOffLine = rows;
  }

  const hasMore = count > offset + messages.length;

  logger.info({
    message: "Messages listed successfully",
    ticketId,
    messageCount: messages.length,
    offlineMessageCount: messagesOffLine.length,
    totalCount: count,
    hasMore
  });

  return {
    messages: messages.reverse(),
    messagesOffLine,
    ticket,
    count,
    hasMore
  };
};

export default ListMessagesService;
