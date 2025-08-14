import { Sequelize } from "sequelize-typescript";
import User from "../models/User";
import Setting from "../models/Setting";
import Contact from "../models/Contact";
import Ticket from "../models/Ticket";
import Whatsapp from "../models/Whatsapp";
import ContactCustomField from "../models/ContactCustomField";
import Message from "../models/Message";
import MessageOffLine from "../models/MessageOffLine";
import AutoReply from "../models/AutoReply";
import StepsReply from "../models/StepsReply";
import StepsReplyAction from "../models/StepsReplyAction";
import Queue from "../models/Queue";
import UsersQueues from "../models/UsersQueues";
import Tenant from "../models/Tenant";
import AutoReplyLogs from "../models/AutoReplyLogs";
import UserMessagesLog from "../models/UserMessagesLog";
import FastReply from "../models/FastReply";
import Tag from "../models/Tag";
import ContactWallet from "../models/ContactWallet";
import ContactTag from "../models/ContactTag";
import Campaign from "../models/Campaign";
import CampaignContacts from "../models/CampaignContacts";
import ApiConfig from "../models/ApiConfig";
import ApiMessage from "../models/ApiMessage";
import LogTicket from "../models/LogTicket";
import ChatFlow from "../models/ChatFlow";
import * as QueueJobs from "../libs/Queue";
import { logger } from "../utils/logger";
import DatabaseHealthService from "../services/DatabaseServices/DatabaseHealthService";
import { appLogCleaner } from "../utils/logCleaner";

interface CustomSequelize extends Sequelize {
  afterConnect?: any;
  afterDisconnect?: any;
}

// eslint-disable-next-line
const dbConfig = require("../config/database");
// import dbConfig from "../config/database";

logger.info("🔧 Inicializando Sequelize...");

const sequelize: CustomSequelize = new Sequelize(dbConfig);

logger.info("📦 Carregando modelos...");

const models = [
  User,
  Contact,
  Ticket,
  Message,
  MessageOffLine,
  Whatsapp,
  ContactCustomField,
  Setting,
  AutoReply,
  StepsReply,
  StepsReplyAction,
  Queue,
  UsersQueues,
  Tenant,
  AutoReplyLogs,
  UserMessagesLog,
  FastReply,
  Tag,
  ContactWallet,
  ContactTag,
  Campaign,
  CampaignContacts,
  ApiConfig,
  ApiMessage,
  LogTicket,
  ChatFlow
];

logger.info(`✅ ${models.length} modelos carregados`);

sequelize.addModels(models);

logger.info("✅ Modelos adicionados ao Sequelize");

// const startLoopDb = () => {
//   // eslint-disable-next-line no-underscore-dangle
//   global._loopDb = setInterval(() => {
//     FindUpdateTicketsInactiveChatBot();
//     console.log("DATABASE CONNECT");
//   }, 60000);
// };

sequelize.afterConnect(async () => {
  logger.info("✅ DATABASE CONNECT - Conexão estabelecida com sucesso!");
  
  try {
    logger.info("🏥 Iniciando monitoramento de saúde do banco...");
    const healthService = DatabaseHealthService.getInstance();
    await healthService.startMonitoring(30000); // Verificar a cada 30 segundos
    logger.info("✅ Monitoramento de saúde iniciado!");
  } catch (error) {
    logger.error("❌ Erro ao iniciar monitoramento de saúde:", error);
  }
  
  try {
    logger.info("🧹 Iniciando limpeza automática de logs...");
    await appLogCleaner.startScheduledCleanup(24); // Limpar logs a cada 24 horas
    logger.info("✅ Limpeza automática de logs iniciada!");
  } catch (error) {
    logger.error("❌ Erro ao iniciar limpeza de logs:", error);
  }
  
  try {
    logger.info("📋 Adicionando jobs em background...");
    QueueJobs.default.add("VerifyTicketsChatBotInactives", {});
    QueueJobs.default.add("SendMessageSchenduled", {});
    logger.info("✅ Jobs em background adicionados!");
  } catch (error) {
    logger.error("❌ Erro ao adicionar jobs:", error);
  }
});

sequelize.afterDisconnect(() => {
  logger.warn("⚠️ DATABASE DISCONNECT - Conexão perdida!");

  // eslint-disable-next-line no-underscore-dangle
  // clearInterval(global._loopDb);
});

// Adicionar tratamento de erros para o pool de conexões com verificação de segurança
try {
  logger.info("🔧 Configurando event listeners do pool de conexões...");
  const connectionManager = (sequelize as any).connectionManager;
  if (connectionManager && connectionManager.pool && typeof connectionManager.pool.on === 'function') {
    const pool = connectionManager.pool;
    
    pool.on('acquire', (connection: any) => {
      logger.debug({
        message: "Database connection acquired",
        connectionId: connection?.processID || 'unknown'
      });
    });

    pool.on('release', (connection: any) => {
      logger.debug({
        message: "Database connection released",
        connectionId: connection?.processID || 'unknown'
      });
    });

    pool.on('error', (error: Error) => {
      logger.error({
        message: "Database pool error",
        error: error.message,
        stack: error.stack
      });
    });

    logger.info("✅ Database pool event listeners configured successfully");
  } else {
    logger.warn("⚠️ Database pool not available or does not support event listeners");
  }
} catch (error) {
  logger.error({
    message: "❌ Error configuring database pool event listeners",
    error: error instanceof Error ? error.message : String(error)
  });
}

logger.info("✅ Sequelize inicializado com sucesso!");

export default sequelize;
