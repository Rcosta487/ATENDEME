import { Request, Response } from "express";
import { Op } from "sequelize";
import AppError from "../errors/AppError";
import Message from "../models/Message";
import Ticket from "../models/Ticket";
import CreateLogTicketService from "../services/TicketServices/CreateLogTicketService";
import CreateTicketService from "../services/TicketServices/CreateTicketService";
import ListTicketsService from "../services/TicketServices/ListTicketsService";
import ShowTicketService from "../services/TicketServices/ShowTicketService";
import UpdateTicketService from "../services/TicketServices/UpdateTicketService";
import DeleteTicketService from "../services/TicketServices/DeleteTicketService";
import ShowLogTicketService from "../services/TicketServices/ShowLogTicketService";
import CreateMessageSystemService from "../services/MessageServices/CreateMessageSystemService";
import Whatsapp from "../models/Whatsapp";
import { getIO } from "../libs/socket";
import { logger } from "../utils/logger";
import SetTicketMessagesAsRead from "../helpers/SetTicketMessagesAsRead";
import { pupa } from "../utils/pupa";
import ResolveTicketService from "../services/TicketServices/ResolveTicketService";
import ListLogTicketService from "../services/TicketServices/ListLogTicketService";
import CheckContactOpenTickets from "../helpers/CheckContactOpenTickets";

type IndexQuery = {
  searchParam: string;
  pageNumber: string;
  status: string[];
  date: string;
  showAll: string;
  withUnreadMessages: string;
  queuesIds: string[];
  isNotAssignedUser: string;
  includeNotQueueDefined: string;
};

interface TicketData {
  contactId: number;
  status: string;
  userId: number;
  isActiveDemand: boolean;
  tenantId: string | number;
  channel: string;
  channelId?: number;
}

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { tenantId, profile } = req.user;
  const {
    searchParam,
    pageNumber,
    status,
    date,
    showAll,
    withUnreadMessages,
    queuesIds,
    isNotAssignedUser,
    includeNotQueueDefined
  } = req.query as IndexQuery;

  const userId = req.user.id;

  const { tickets, count, hasMore } = await ListTicketsService({
    searchParam,
    pageNumber,
    status,
    date,
    showAll,
    userId,
    withUnreadMessages,
    queuesIds,
    isNotAssignedUser,
    includeNotQueueDefined,
    tenantId,
    profile
  });

  return res.status(200).json({ tickets, count, hasMore });
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const { tenantId } = req.user;
  const { contactId, status, userId, channel, channelId }: TicketData =
    req.body;

  const ticket = await CreateTicketService({
    contactId,
    status,
    userId,
    tenantId,
    channel,
    channelId
  });

  // se ticket criado pelo próprio usuário, não emitir socket.
  if (!userId) {
    const io = getIO();
    io.to(`${tenantId}:${ticket.status}`).emit(`${tenantId}:ticket`, {
      action: "create",
      ticket
    });
  }

  return res.status(200).json(ticket);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { ticketId } = req.params;
  const { tenantId } = req.user;
  const userId = req.user.id;

  const ticket = await ShowTicketService({ id: ticketId, tenantId });
  
  // Buscar mensagens agendadas apenas para este ticket específico
  const where = {
    ticketId: parseInt(ticketId),
    scheduleDate: { [Op.not]: null },
    status: "pending",
    tenantId
  };
  
  const scheduledMessages = await Message.findAll({
    where,
    include: [
      "contact",
      {
        model: Ticket,
        where: { 
          id: parseInt(ticketId),
          tenantId 
        },
        required: true
      }
    ],
    order: [["scheduleDate", "ASC"]]
  });

  ticket.setDataValue("scheduledMessages", scheduledMessages);

  await CreateLogTicketService({
    userId,
    ticketId,
    type: "access"
  });

  return res.status(200).json(ticket);
};

export const update = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const { tenantId } = req.user;
  const userIdRequest = req.user.id;
  const { isTransference } = req.body;

  const ticketData: TicketData = { ...req.body, tenantId };

  const { ticket } = await UpdateTicketService({
    ticketData,
    ticketId,
    isTransference,
    userIdRequest
  });

  // A lógica de mensagem de despedida foi movida para o ResolveTicketService
  // para evitar o problema de tickets sendo fechados antes da mensagem ser enviada

  return res.status(200).json(ticket);
};

export const remove = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;
  const { tenantId } = req.user;
  const userId = req.user.id;

  const ticket = await DeleteTicketService({ id: ticketId, tenantId, userId });

  const io = getIO();
  io.to(`${tenantId}:${ticket.status}`)
    .to(`${tenantId}:${ticketId}`)
    .to(`${tenantId}:notification`)
    .emit(`${tenantId}:ticket`, {
      action: "delete",
      ticketId: +ticketId
    });

  return res.status(200).json({ message: "ticket deleted" });
};

export const showLogsTicket = async (
  req: Request,
  res: Response
): Promise<Response> => {
  const { ticketId } = req.params;

  const logsTicket = await ShowLogTicketService({ ticketId });

  return res.status(200).json(logsTicket);
};

// Novo endpoint: Encerrar ticket sem despedida e marcar como lido
export const closeWithoutFarewell = async (req, res) => {
  const { ticketId } = req.params;
  const { tenantId } = req.user;
  const userIdRequest = req.user.id;

  // Buscar o ticket com todos os relacionamentos necessários
  const ticket = await ShowTicketService({ id: ticketId, tenantId });

  // Marcar como lido no WhatsApp (mesmo padrão do UpdateTicketService)
  await SetTicketMessagesAsRead(ticket);

  // Atualizar status para closed, sem enviar despedida
  await ticket.update({ status: 'closed' });

  // Logar encerramento
  await CreateLogTicketService({
    userId: userIdRequest,
    ticketId: ticket.id,
    type: "closed"
  });

  return res.status(200).json(ticket);
};

// Novo endpoint: Resolver ticket (enviar despedida e depois fechar)
export const resolveTicket = async (req: Request, res: Response): Promise<Response> => {
  const { ticketId } = req.params;
  const { tenantId } = req.user;
  const userId = req.user.id;

  try {
    const result = await ResolveTicketService({
      ticketId,
      tenantId,
      userId
    });

    return res.status(200).json({
      message: "Ticket resolvido com sucesso",
      ticket: result.ticket,
      messageSent: result.messageSent
    });

  } catch (error) {
    logger.error(`[RESOLVE_TICKET_CONTROLLER] Erro ao resolver ticket ${ticketId}: ${error.message}`);
    
    return res.status(error.statusCode || 500).json({
      error: error.message || "Erro interno ao resolver ticket",
      details: error.stack
    });
  }
};
