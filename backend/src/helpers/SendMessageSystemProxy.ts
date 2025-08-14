import { getInstaBot } from "../libs/InstaBot";
import { getTbot } from "../libs/tbot";
import InstagramSendMessagesSystem from "../services/InstagramBotServices/InstagramSendMessagesSystem";
import TelegramSendMessagesSystem from "../services/TbotServices/TelegramSendMessagesSystem";
import SendWhatsAppMedia from "../services/WbotServices/SendWhatsAppMedia";
import SendWhatsAppMessage from "../services/WbotServices/SendWhatsAppMessage";
import { logger } from "../utils/logger";

type Payload = {
  ticket: any;
  messageData: any;
  media: any;
  userId: any;
};

const SendMessageSystemProxy = async ({
  ticket,
  messageData,
  media,
  userId
}: Payload): Promise<any> => {
  let message;

  try {
    if (messageData.mediaName) {
      switch (ticket.channel) {
        case "instagram":
          message = await InstagramSendMessagesSystem(
            getInstaBot(ticket.whatsappId),
            ticket,
            { ...messageData, media }
          );
          break;
        case "telegram":
          message = await TelegramSendMessagesSystem(
            getTbot(ticket.whatsappId),
            ticket,
            { ...messageData, media }
          );
          break;
        default:
          message = await SendWhatsAppMedia({ media, ticket, userId });
          break;
      }
    } else {
      switch (ticket.channel) {
        case "instagram":
          message = await InstagramSendMessagesSystem(
            getInstaBot(ticket.whatsappId),
            ticket,
            messageData
          );
          break;
        case "telegram":
          message = await TelegramSendMessagesSystem(
            getTbot(ticket.whatsappId),
            ticket,
            messageData
          );
          break;
        default:
          message = await SendWhatsAppMessage({
            body: messageData.body,
            ticket,
            quotedMsg: messageData?.quotedMsg
          });
          break;
      }
    }
    if (!message) {
      logger.error("SendMessageSystemProxy: Nenhuma mensagem retornada", { ticket, messageData, media, userId });
    }
    return message;
  } catch (error) {
    logger.error("SendMessageSystemProxy: Erro ao enviar mensagem", { error, ticket, messageData, media, userId });
    return null;
  }
};

export default SendMessageSystemProxy;
