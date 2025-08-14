import sequelize from "../../database";
import { logger } from "../../utils/logger";
import { retryDatabaseOperation } from "../../utils/retry";

interface DatabaseHealth {
  status: "healthy" | "unhealthy" | "degraded";
  connections: {
    active: number;
    idle: number;
    total: number;
  };
  responseTime: number;
  lastCheck: Date;
  errors: string[];
}

class DatabaseHealthService {
  private static instance: DatabaseHealthService;
  private healthStatus: DatabaseHealth = {
    status: "healthy",
    connections: { active: 0, idle: 0, total: 0 },
    responseTime: 0,
    lastCheck: new Date(),
    errors: []
  };

  private constructor() {}

  public static getInstance(): DatabaseHealthService {
    if (!DatabaseHealthService.instance) {
      DatabaseHealthService.instance = new DatabaseHealthService();
    }
    return DatabaseHealthService.instance;
  }

  public async checkHealth(): Promise<DatabaseHealth> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Verificar conexão
      await retryDatabaseOperation(async () => {
        await sequelize.authenticate();
      });

      // Verificar pool de conexões
      const pool = (sequelize as any).connectionManager.pool;
      const connections = {
        active: pool._inUseObjects.length,
        idle: pool._factory._count - pool._inUseObjects.length,
        total: pool._factory._count
      };

      const responseTime = Date.now() - startTime;

      // Determinar status baseado na resposta
      let status: "healthy" | "unhealthy" | "degraded" = "healthy";
      
      if (responseTime > 1000) {
        status = "degraded";
        errors.push("High response time");
      }

      if (connections.active > connections.total * 0.8) {
        status = "degraded";
        errors.push("High connection usage");
      }

      this.healthStatus = {
        status,
        connections,
        responseTime,
        lastCheck: new Date(),
        errors
      };

      logger.info({
        message: "Database health check completed",
        status,
        responseTime,
        connections,
        errors: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      this.healthStatus = {
        status: "unhealthy",
        connections: { active: 0, idle: 0, total: 0 },
        responseTime: Date.now() - startTime,
        lastCheck: new Date(),
        errors: [error.message]
      };

      logger.error({
        message: "Database health check failed",
        error: error.message,
        responseTime: this.healthStatus.responseTime
      });
    }

    return this.healthStatus;
  }

  public getHealthStatus(): DatabaseHealth {
    return this.healthStatus;
  }

  public async startMonitoring(intervalMs: number = 30000): Promise<void> {
    logger.info({
      message: "Starting database health monitoring",
      intervalMs
    });

    setInterval(async () => {
      await this.checkHealth();
    }, intervalMs);
  }

  public async testConnection(): Promise<boolean> {
    try {
      await retryDatabaseOperation(async () => {
        await sequelize.authenticate();
      });
      return true;
    } catch (error) {
      logger.error({
        message: "Database connection test failed",
        error: error.message
      });
      return false;
    }
  }
}

export default DatabaseHealthService; 