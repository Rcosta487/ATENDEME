/* eslint-disable import/no-extraneous-dependencies */
/* eslint-disable @typescript-eslint/no-var-requires */
import "reflect-metadata";
import "express-async-errors";
import "./config-env";
import { createServer } from "http";
import { env } from "process";
import express from "express";
import GracefulShutdown from "http-graceful-shutdown";
import bootstrap from "./boot";
import { initIO } from "../libs/socket";
import { StartAllWhatsAppsSessions } from "../services/WbotServices/StartAllWhatsAppsSessions";
import { logger } from "../utils/logger";

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export default async function application() {
  try {
    logger.info("🚀 Iniciando aplicação...");
    
    const app: any = express();
    const httpServer: any = createServer(app);
    const port = app.get("port") || env.PORT || 3100;
    
    logger.info("⚙️ Configurações da aplicação:", {
      port,
      nodeEnv: env.NODE_ENV,
      backendUrl: env.BACKEND_URL
    });

    logger.info("🔧 Executando bootstrap da aplicação...");
    await bootstrap(app);
    logger.info("✅ Bootstrap concluído com sucesso!");

    async function start() {
      try {
        const host = app.get("host") || "0.0.0.0";
        logger.info(`🌐 Iniciando servidor HTTP em ${host}:${port}...`);
        
        app.server = httpServer.listen(port, host, async () => {
          logger.info(`✅ Servidor HTTP iniciado com sucesso: http://${host}:${port}/`);
        });

        logger.info("🔌 Inicializando Socket.IO...");
        initIO(app.server);
        logger.info("✅ Socket.IO inicializado com sucesso!");

        logger.info("🤖 Iniciando sessões do WhatsApp...");
        await StartAllWhatsAppsSessions();
        logger.info("✅ Sessões do WhatsApp iniciadas com sucesso!");
        
        logger.info("🛡️ Configurando graceful shutdown...");
        GracefulShutdown(app.server);
        logger.info("✅ Graceful shutdown configurado!");
        
        logger.info("🎉 Aplicação iniciada com sucesso!");
      } catch (error) {
        logger.error("❌ Erro ao iniciar aplicação:", {
          error: error.message,
          stack: error.stack
        });
        throw error;
      }
    }

    async function close() {
      logger.info("🔄 Iniciando processo de shutdown da aplicação...");
      return new Promise<void>((resolve, reject) => {
        httpServer.close(err => {
          if (err) {
            logger.error("❌ Erro ao fechar servidor:", err);
            reject(err);
          } else {
            logger.info("✅ Servidor fechado com sucesso!");
            resolve();
          }
        });
      });
    }

    process.on("SIGTERM", () => {
      logger.info("📡 Recebido sinal SIGTERM, iniciando shutdown...");
      close();
    });

    process.on("SIGINT", () => {
      logger.info("📡 Recebido sinal SIGINT, iniciando shutdown...");
      close();
    });

    app.start = start;
    app.close = close;

    logger.info("✅ Aplicação configurada com sucesso!");
    return app;
  } catch (error) {
    logger.error("💥 Erro fatal na inicialização da aplicação:", {
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
}
