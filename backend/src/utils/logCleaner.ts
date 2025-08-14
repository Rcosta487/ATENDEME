import { readdir, stat, unlink } from "fs/promises";
import { join } from "path";
import { logger } from "./logger";

interface LogCleanerOptions {
  logDirectory: string;
  maxAgeDays: number;
  maxSizeMB: number;
  filePattern: RegExp;
}

class LogCleaner {
  private options: LogCleanerOptions;

  constructor(options: LogCleanerOptions) {
    this.options = options;
  }

  public async cleanOldLogs(): Promise<void> {
    try {
      const files = await readdir(this.options.logDirectory);
      const now = Date.now();
      const maxAgeMs = this.options.maxAgeDays * 24 * 60 * 60 * 1000;

      let deletedCount = 0;
      let totalSizeFreed = 0;

      for (const file of files) {
        if (!this.options.filePattern.test(file)) {
          continue;
        }

        const filePath = join(this.options.logDirectory, file);
        const fileStats = await stat(filePath);

        // Verificar idade do arquivo
        const fileAge = now - fileStats.mtime.getTime();
        const fileSizeMB = fileStats.size / (1024 * 1024);

        if (fileAge > maxAgeMs || fileSizeMB > this.options.maxSizeMB) {
          try {
            await unlink(filePath);
            deletedCount++;
            totalSizeFreed += fileSizeMB;

            logger.info({
              message: "Deleted old log file",
              file,
              age: Math.round(fileAge / (24 * 60 * 60 * 1000)),
              size: Math.round(fileSizeMB * 100) / 100
            });
          } catch (deleteError) {
            logger.error({
              message: "Failed to delete log file",
              file,
              error: deleteError.message
            });
          }
        }
      }

      if (deletedCount > 0) {
        logger.info({
          message: "Log cleanup completed",
          deletedCount,
          totalSizeFreed: Math.round(totalSizeFreed * 100) / 100
        });
      }
    } catch (error) {
      logger.error({
        message: "Log cleanup failed",
        error: error.message,
        stack: error.stack
      });
    }
  }

  public async startScheduledCleanup(intervalHours: number = 24): Promise<void> {
    logger.info({
      message: "Starting scheduled log cleanup",
      intervalHours,
      options: this.options
    });

    // Executar limpeza imediatamente
    await this.cleanOldLogs();

    // Agendar limpeza periódica
    setInterval(async () => {
      await this.cleanOldLogs();
    }, intervalHours * 60 * 60 * 1000);
  }
}

// Instância padrão para logs da aplicação
export const appLogCleaner = new LogCleaner({
  logDirectory: "./logs",
  maxAgeDays: 7, // Manter logs por 7 dias
  maxSizeMB: 50, // Máximo 50MB por arquivo
  filePattern: /\.logg?$/ // Arquivos .log ou .logg
});

export default LogCleaner; 