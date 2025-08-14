import { Application } from "express";
import database from "./database";
import modules from "./modules";
import express from "./express";
import bullMQ from "./bull";
import waitForPostgresConnection from "./awaitPostgresConnection";
import { logger } from "../utils/logger";

export default async function bootstrap(app: Application): Promise<void> {
  try {
    logger.info("🚀 Iniciando processo de bootstrap da aplicação...");
    
    logger.info("📊 Tentando conectar com PostgreSQL...");
    await waitForPostgresConnection();
    logger.info("✅ Conexão com PostgreSQL estabelecida com sucesso!");
    
    logger.info("🌐 Configurando Express...");
    await express(app);
    logger.info("✅ Express configurado com sucesso!");
    
    logger.info("🗄️ Configurando banco de dados...");
    await database(app);
    logger.info("✅ Banco de dados configurado com sucesso!");
    
    logger.info("📦 Configurando módulos...");
    await modules(app);
    logger.info("✅ Módulos configurados com sucesso!");
    
    logger.info("🐂 Configurando BullMQ...");
    await bullMQ(app);
    logger.info("✅ BullMQ configurado com sucesso!");
    
    logger.info("🎉 Bootstrap da aplicação concluído com sucesso!");
  } catch (error) {
    logger.error("❌ Erro durante o bootstrap da aplicação:", {
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
    throw error;
  }
}
