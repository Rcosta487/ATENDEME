import { readFileSync } from "fs";
import moment from "moment";
import expressInstance, { Request, Response, NextFunction } from "express";
import * as Sentry from "@sentry/node";
import routes from "../routes";
import uploadConfig from "../config/upload";
import AppError from "../errors/AppError";
import { logger } from "../utils/logger";
import { errorHandler } from "../middleware/errorHandler";

export default async function modules(app): Promise<void> {
  const { version } = JSON.parse(readFileSync("./package.json").toString());
  const started = new Date();
  const { env } = process;

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    serverName: env.BACKEND_URL,
    release: version
  });

  app.get("/health", async (req, res) => {
    let checkConnection;
    try {
      checkConnection = "Servidor disponível!";
    } catch (e) {
      checkConnection = `Servidor indisponível! ${e}`;
    }
    res.json({
      started: moment(started).format("DD/MM/YYYY HH:mm:ss"),
      currentVersion: version,
      uptime: (Date.now() - Number(started)) / 1000,
      statusService: checkConnection
    });
  });
  
  app.get('/', (req, res) => {
      res.send(`Backend está funcionando corretamente. Acesse o frontend: <a href="${env.FRONTEND_URL}">${env.FRONTEND_URL}</a>`);
  });

  
  app.use(Sentry.Handlers.requestHandler());

  app.use("/public", expressInstance.static(uploadConfig.directory));

  app.use(routes);
  app.use(Sentry.Handlers.errorHandler());

  // Usar o novo middleware de tratamento de erros
  app.use(errorHandler);

  logger.info("modules routes already in server!");
}
