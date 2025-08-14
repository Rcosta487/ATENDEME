require("../app/config-env");
import { logger } from "../utils/logger";

const dbConfig = {
  define: {
    charset: "utf8mb4",
    collate: "utf8mb4_bin"
    // freezeTableName: true
  },
  pool: {
    max: Number(process.env.POSTGRES_POOL_MAX) || 10,
    min: Number(process.env.POSTGRES_POOL_MIN) >= 0 ? Number(process.env.POSTGRES_POOL_MIN) : 2,
    acquire: Number(process.env.POSTGRES_POOL_ACQUIRE) || 60000,
    idle: Number(process.env.POSTGRES_POOL_IDLE) || 10000,
    evict: Number(process.env.POSTGRES_POOL_EVICT) || 1000,
    validate: async (connection: any) => {
      try {
        await connection.query('SELECT 1');
        return true;
      } catch (error) {
        logger.error("❌ Validação de conexão falhou:", error);
        return false;
      }
    }
  },
  dialect: process.env.DB_DIALECT || "postgres",
  timezone: "UTC",
  host: process.env.POSTGRES_HOST || "localhost",
  port: process.env.DB_PORT || "5432",
  database: process.env.POSTGRES_DB || "wchats",
  username: process.env.POSTGRES_USER || "postgres",
  password: process.env.POSTGRES_PASSWORD || "marina@0509",
  logging: process.env.NODE_ENV === "development" ? console.log : false,
  retry: {
    max: 5,
    match: [
      /Deadlock/i,
      /Connection lost/i,
      /Connection terminated/i,
      /SequelizeConnectionError/i,
      /SequelizeConnectionRefusedError/i,
      /SequelizeHostNotFoundError/i,
      /SequelizeHostNotReachableError/i,
      /SequelizeInvalidConnectionError/i,
      /SequelizeConnectionTimedOutError/i,
      /SequelizeConnectionAcquireTimeoutError/i,
      /SequelizePoolExhaustedError/i
    ]
  },
  dialectOptions: {
    statement_timeout: 30000,
    idle_in_transaction_session_timeout: 30000,
    connect_timeout: 60000
  }
};

// Log das configurações do banco (sem senha)
logger.info("📋 Configurações do banco de dados:", {
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  username: dbConfig.username,
  dialect: dbConfig.dialect,
  poolMax: dbConfig.pool.max,
  poolMin: dbConfig.pool.min,
  connectTimeout: dbConfig.dialectOptions.connect_timeout
});

module.exports = dbConfig;
