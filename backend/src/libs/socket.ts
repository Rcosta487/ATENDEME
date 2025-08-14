import { Server as SocketIO } from "socket.io";
import socketRedis from "socket.io-redis";
import { Server } from "http";
import AppError from "../errors/AppError";
import decodeTokenSocket from "./decodeTokenSocket";
import { logger } from "../utils/logger";
import User from "../models/User";
import Chat from "./socketChat/Chat";

let io: SocketIO;

export const initIO = (httpServer: Server): SocketIO => {
  logger.info('Initializing Socket.IO...');
  io = new SocketIO(httpServer, {
    path: '/atendeme/socket.io/',
    cors: {
      origin: "*"
    },
    pingTimeout: 180000,
    pingInterval: 60000
  });
  logger.info('Socket.IO initialized successfully with path: /atendeme/socket.io/');

  const connRedis = {
    host: process.env.IO_REDIS_SERVER || 'localhost',
    port: Number(process.env.IO_REDIS_PORT) || 6379,
    username: process.env.IO_REDIS_USERNAME,
    password: process.env.IO_REDIS_PASSWORD || 'izing'
  };

  // apresentando problema na assinatura
  const redis = socketRedis as any;
  
  try {
    io.adapter(redis(connRedis));
    logger.info('Socket.IO Redis adapter configured successfully');
  } catch (error) {
    logger.error('Failed to configure Socket.IO Redis adapter:', error);
    // Continue without Redis adapter if it fails
  }

  io.use(async (socket, next) => {
    try {
      const token = socket?.handshake?.auth?.token;
      logger.warn(`[SOCKET AUTH] Token recebido: ${token}`);
      if (!token) {
        logger.warn('Socket connection attempt without token');
        return next(new Error("No token provided"));
      }
      
      const verify = decodeTokenSocket(token);
      if (verify.isValid) {
        const auth = socket?.handshake?.auth;
        socket.handshake.auth = {
          ...auth,
          ...verify.data,
          id: String(verify.data.id),
          tenantId: String(verify.data.tenantId)
        };

        const user = await User.findByPk(verify.data.id, {
          attributes: [
            "id",
            "tenantId",
            "name",
            "email",
            "profile",
            "status",
            "lastLogin",
            "lastOnline"
          ]
        });
        
        logger.info(`🔍 Buscando usuário com ID: ${verify.data.id}`);
        logger.info(`📋 Dados do token decodificado:`, {
          id: verify.data.id,
          profile: verify.data.profile,
          tenantId: verify.data.tenantId
        });
        
        if (!user) {
          logger.error(`❌ User not found for socket connection: ${verify.data.id}`);
          logger.error(`🔍 Verificando se o usuário existe no banco...`);
          
          // Verificar se o usuário existe
          const allUsers = await User.findAll({
            attributes: ["id", "name", "email"],
            limit: 10
          });
          logger.info(`📊 Usuários encontrados no banco:`, allUsers.map(u => ({ id: u.id, name: u.name })));
          
          return next(new Error("User not found"));
        }
        
        logger.info(`✅ Usuário encontrado: ${user.name} (ID: ${user.id})`);
        socket.handshake.auth.user = user;
        return next();
      }
      
      logger.warn(`Invalid token for socket connection: ${socket.id}`);
      return next(new Error("authentication error"));
    } catch (error) {
      logger.error(`Socket authentication error: ${error}`);
      socket.emit(`tokenInvalid:${socket.id}`);
      return next(new Error("authentication error"));
    }
  });

  io.on("connection", socket => {
    const { tenantId } = socket.handshake.auth;
    if (tenantId) {
      logger.info({
        message: "Client connected in tenant",
        data: { 
          tenantId, 
          userId: socket.handshake.auth.user?.id,
          socketId: socket.id 
        }
      });

      // create room to tenant
      socket.join(tenantId.toString());

      socket.on(`${tenantId}:joinChatBox`, ticketId => {
        logger.info(`Client joined a ticket channel ${tenantId}:${ticketId}`);
        socket.join(`${tenantId}:${ticketId}`);
      });

      socket.on(`${tenantId}:joinNotification`, () => {
        logger.info(
          `A client joined notification channel ${tenantId}:notification`
        );
        socket.join(`${tenantId}:notification`);
      });

      socket.on(`${tenantId}:joinTickets`, status => {
        logger.info(
          `A client joined to ${tenantId}:${status} tickets channel.`
        );
        socket.join(`${tenantId}:${status}`);
      });
      
      Chat.register(socket);
    }

    socket.on("disconnect", (reason: any) => {
      logger.info({
        message: `SOCKET Client disconnected`,
        data: { 
          tenantId, 
          userId: socket.handshake.auth.user?.id,
          socketId: socket.id,
          reason 
        }
      });
    });
  });
  
  return io;
};

export const getIO = (): SocketIO => {
  if (!io) {
    throw new AppError("Socket IO not initialized");
  }
  return io;
};
