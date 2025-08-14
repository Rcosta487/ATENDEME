import { exec } from "child_process";
import { promisify } from "util";
import { Sequelize } from "sequelize";
import { logger } from "../utils/logger";

const execAsync = promisify(exec);

// eslint-disable-next-line
const dbConfig = require("../config/database");

// Função para aguardar a conexão com o PostgreSQL
const waitForPostgresConnection = async function () {
  logger.info("🔍 Iniciando verificação de conexão com PostgreSQL...");
  logger.info("📋 Configurações do banco:", {
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    username: dbConfig.username,
    dialect: dbConfig.dialect
  });

  const sequelize = new Sequelize(dbConfig);
  let attemptCount = 0;
  const maxAttempts = 20; // 20 tentativas = 100 segundos

  while (attemptCount < maxAttempts) {
    attemptCount++;
    logger.info(`🔄 Tentativa ${attemptCount}/${maxAttempts} de conexão com PostgreSQL...`);
    
    try {
      logger.info("🔐 Tentando autenticar com o banco de dados...");
      await sequelize.authenticate();
      logger.info("✅ Conexão com o PostgreSQL estabelecida com sucesso!");

      if (process.env.NODE_ENV === "production") {
        logger.info("🏭 Ambiente de produção detectado. Iniciando execução das migrations...");
        try {
          logger.info("📝 Executando comando: npx sequelize db:migrate");
          const { stdout, stderr } = await execAsync("npx sequelize db:migrate");
          
          if (stdout) {
            logger.info(`📤 Saída do comando migration: ${stdout}`);
          }
          
          if (stderr && !stderr.toLowerCase().includes('npm warn')) {
            logger.error(`❌ Erro ao executar migration: ${stderr}`);
            throw new Error(`Erro ao executar migration: ${stderr}`);
          }
          
          logger.info("✅ Migrations executadas com sucesso!");
        } catch (migrationError) {
          logger.error("❌ Erro detalhado ao executar migrations:", {
            error: migrationError.message,
            stack: migrationError.stack,
            code: migrationError.code,
            signal: migrationError.signal
          });
          throw migrationError;
        }
      } else {
        logger.info("🛠️ Ambiente de desenvolvimento detectado. Pulando migrations.");
      }
      
      break;
    } catch (error) {
      logger.error(`❌ Falha na tentativa ${attemptCount}/${maxAttempts}:`, {
        error: error.message,
        code: error.code,
        errno: error.errno,
        syscall: error.syscall,
        address: error.address,
        port: error.port
      });
      
      if (attemptCount >= maxAttempts) {
        logger.error("💥 Número máximo de tentativas atingido. Falha na conexão com PostgreSQL.");
        throw new Error(`Falha na conexão com PostgreSQL após ${maxAttempts} tentativas: ${error.message}`);
      }
      
      logger.info(`⏳ Aguardando 5 segundos antes da próxima tentativa...`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
};

export default waitForPostgresConnection;
