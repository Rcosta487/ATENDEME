import { logger } from "./logger";

interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  backoff?: number;
  onRetry?: (attempt: number, error: Error) => void;
}

export const retry = async <T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 2,
    onRetry
  } = options;

  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      logger.warn({
        message: "Operation failed, retrying",
        attempt,
        maxAttempts,
        error: error.message,
        operation: operation.toString()
      });

      if (attempt === maxAttempts) {
        logger.error({
          message: "Operation failed after all retry attempts",
          maxAttempts,
          finalError: error.message
        });
        throw lastError;
      }

      if (onRetry) {
        onRetry(attempt, lastError);
      }

      // Aguarda antes da próxima tentativa com backoff exponencial
      const waitTime = delay * Math.pow(backoff, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  throw lastError!;
};

// Função específica para operações de banco de dados
export const retryDatabaseOperation = async <T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> => {
  return retry(operation, {
    maxAttempts: 3,
    delay: 500,
    backoff: 1.5,
    onRetry: (attempt, error) => {
      logger.info({
        message: "Database operation retry",
        attempt,
        error: error.message
      });
    },
    ...options
  });
}; 