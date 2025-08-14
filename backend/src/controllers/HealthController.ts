import { Request, Response } from "express";
import DatabaseHealthService from "../services/DatabaseServices/DatabaseHealthService";
import { logger } from "../utils/logger";

export const healthCheck = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const healthService = DatabaseHealthService.getInstance();
    const dbHealth = await healthService.checkHealth();

    const healthStatus = {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: dbHealth,
      memory: {
        used: process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal,
        external: process.memoryUsage().external
      },
      version: process.env.npm_package_version || "1.0.0"
    };

    // Determinar status geral
    if (dbHealth.status === "unhealthy") {
      healthStatus.status = "error";
      return res.status(503).json(healthStatus);
    }

    if (dbHealth.status === "degraded") {
      healthStatus.status = "warning";
      return res.status(200).json(healthStatus);
    }

    return res.status(200).json(healthStatus);
  } catch (error) {
    logger.error({
      message: "Health check failed",
      error: error.message,
      stack: error.stack
    });

    return res.status(503).json({
      status: "error",
      timestamp: new Date().toISOString(),
      error: "Health check failed",
      message: error.message
    });
  }
};

export const databaseHealth = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const healthService = DatabaseHealthService.getInstance();
    const dbHealth = await healthService.checkHealth();

    return res.status(200).json({
      status: dbHealth.status,
      timestamp: new Date().toISOString(),
      database: dbHealth
    });
  } catch (error) {
    logger.error({
      message: "Database health check failed",
      error: error.message,
      stack: error.stack
    });

    return res.status(503).json({
      status: "error",
      timestamp: new Date().toISOString(),
      error: "Database health check failed",
      message: error.message
    });
  }
};

export const testConnection = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const healthService = DatabaseHealthService.getInstance();
    const isConnected = await healthService.testConnection();

    if (isConnected) {
      return res.status(200).json({
        status: "ok",
        message: "Database connection successful",
        timestamp: new Date().toISOString()
      });
    } else {
      return res.status(503).json({
        status: "error",
        message: "Database connection failed",
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    logger.error({
      message: "Database connection test failed",
      error: error.message,
      stack: error.stack
    });

    return res.status(503).json({
      status: "error",
      message: "Database connection test failed",
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
}; 