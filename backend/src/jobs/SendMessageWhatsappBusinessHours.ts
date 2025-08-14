/* eslint-disable @typescript-eslint/no-explicit-any */
import { logger } from "../utils/logger";
import { getWbot } from "../libs/wbot";

export default {
  key: "SendMessageWhatsappBusinessHours",
  options: {
    delay: 60000,
    attempts: 1,
    backoff: {
      type: "fixed",
      delay: 60000 * 5 // 5 min
    }
  },
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async handle({ data }: any) {
    try {
      const wbot = getWbot(data.ticket.whatsappId);
      const message = await wbot.sendMessage(
        `${data.ticket.contact.number}@c.us`,
        data.tenant.messageBusinessHours,
        {
          linkPreview: false
        }
      );

      const result = {
        message,
        messageBusinessHours: data.tenant.messageBusinessHours,
        ticket: data.ticket
      };

      return result;
    } catch (error) {
      logger.error({ message: "Error send message business hours", error });
      // Corrigindo o tratamento de erro para evitar [object Object]
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(errorMessage);
    }
  }
};
