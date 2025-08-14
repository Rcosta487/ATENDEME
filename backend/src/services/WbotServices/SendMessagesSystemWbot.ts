/* eslint-disable no-restricted-syntax */
/* eslint-disable no-await-in-loop */
import { join } from "path";
import {
  Message as WbotMessage,
  Buttons,
  Client,
  List,
  MessageMedia
} from "whatsapp-web.js";
import { Op } from "sequelize";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { logger } from "../../utils/logger";
import { sleepRandomTime } from "../../utils/sleepRandomTime";
import Contact from "../../models/Contact";
import GetWbotMessage from "../../helpers/GetWbotMessage";
// import SetTicketMessagesAsRead from "../../helpers/SetTicketMessagesAsRead";

interface Session extends Client {
  id: number;
}

const SendMessagesSystemWbot = async (
  wbot: Session,
  tenantId: number | string
): Promise<void> => {
  const where = {
    fromMe: true,
    messageId: { [Op.is]: null },
    status: "pending",
    [Op.or]: [
      {
        scheduleDate: {
          [Op.lte]: new Date()
        }
      },
      {
        scheduleDate: { [Op.is]: null }
      }
    ]
  };
  const messages = await Message.findAll({
    where,
    include: [
      {
        model: Contact,
        as: "contact",
        where: {
          tenantId,
          number: {
            [Op.notIn]: ["", "null"]
          }
        }
      },
      {
        model: Ticket,
        as: "ticket",
        where: {
          tenantId,
          [Op.or]: {
            status: { [Op.ne]: "closed" },
            isFarewellMessage: true
          },
          channel: "whatsapp",
          whatsappId: wbot.id
        },
        include: ["contact"]
      },
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      }
    ],
    order: [["createdAt", "ASC"]]
  });
  let sendedMessage;

  // logger.info(
  //   `SystemWbot SendMessages | Count: ${messages.length} | Tenant: ${tenantId} `
  // );

  for (const message of messages) {
    let quotedMsgSerializedId: string | undefined;
    const { ticket } = message;
    const contactNumber = ticket.contact.number;
    const typeGroup = ticket?.isGroup ? "g" : "c";
    const chatId = `${contactNumber}@${typeGroup}.us`;

    if (message.quotedMsg) {
      const inCache: WbotMessage | undefined = await GetWbotMessage(
        ticket,
        message.quotedMsg.messageId,
        200
      );
      if (inCache) {
        quotedMsgSerializedId = inCache?.id?._serialized || undefined;
      } else {
        quotedMsgSerializedId = undefined;
      }
      // eslint-disable-next-line no-underscore-dangle
    }

    try {
      if (message.mediaType !== "chat" && message.mediaName) {
        const customPath = join(__dirname, "..", "..", "..", "public");
        const mediaPath = join(customPath, message.mediaName);
        const newMedia = MessageMedia.fromFilePath(mediaPath);
        console.log("[wbot] Enviando mensagem de mídia", {
          chatId,
          mediaPath,
          quotedMsgSerializedId,
          messageId: message.id,
          mediaType: message.mediaType,
          mediaName: message.mediaName
        });
        sendedMessage = await wbot.sendMessage(chatId, newMedia, {
          quotedMessageId: quotedMsgSerializedId,
          linkPreview: false, // fix: send a message takes 2 seconds when there's a link on message body
          sendAudioAsVoice: true
        });
        console.log("[wbot] Retorno sendMessage (media):", sendedMessage);
        if (!sendedMessage) {
          console.error("[wbot] Retorno sendMessage (media) foi undefined ou null", {
            chatId,
            mediaPath,
            messageId: message.id
          });
        }
        logger.info("sendMessage media");
        logger.info(`[DEBUG] Retorno wbot.sendMessage (media): ${JSON.stringify(sendedMessage)}`);
      } else {
        console.log("[wbot] Enviando mensagem de texto", {
          chatId,
          body: message.body,
          quotedMsgSerializedId,
          messageId: message.id
        });
        sendedMessage = await wbot.sendMessage(chatId, message.body, {
          quotedMessageId: quotedMsgSerializedId,
          linkPreview: false // fix: send a message takes 2 seconds when there's a link on message body
        });
        console.log("[wbot] Retorno sendMessage (text):", sendedMessage);
        if (!sendedMessage) {
          console.error("[wbot] Retorno sendMessage (text) foi undefined ou null", {
            chatId,
            body: message.body,
            messageId: message.id
          });
        }
        logger.info("sendMessage text");
        logger.info(`[DEBUG] Retorno wbot.sendMessage (text): ${JSON.stringify(sendedMessage)}`);
      }

      // Checagem defensiva para evitar erro de id
      let messageId = undefined;
      if (sendedMessage && sendedMessage.id && sendedMessage.id.id) {
        messageId = sendedMessage.id.id;
      } else {
        console.error("[wbot] sendedMessage.id.id indefinido", { sendedMessage, messageId: message.id, chatId, ticketId: ticket.id });
        logger.error(`[ERRO-DEFENSIVO] sendedMessage.id.id indefinido | sendedMessage: ${JSON.stringify(sendedMessage)} | message.id: ${message.id} | chatId: ${chatId} | ticketId: ${ticket.id}`);
      }

      // enviar old_id para substituir no front a mensagem corretamente
      const messageToUpdate = {
        ...message,
        ...sendedMessage,
        id: message.id,
        messageId: messageId,
        status: "sended"
      };

      await Message.update(
        { ...messageToUpdate },
        { where: { id: message.id } }
      );

      // delay para processamento da mensagem
      await sleepRandomTime({
        minMilliseconds: Number(process.env.MIN_SLEEP_INTERVAL || 500),
        maxMilliseconds: Number(process.env.MAX_SLEEP_INTERVAL || 2000)
      });
    } catch (error) {
      const idMessage = message.id;
      const ticketId = message.ticket.id;

      // Tratamento específico para erros do webwhatsapp.js
      if (error.code === "ENOENT") {
        await Message.destroy({
          where: { id: message.id }
        });
      }

      // Verificar se é um erro de sessão fechada
      const errorMessage = String(error).toLowerCase();
      if (errorMessage.includes("session closed") || 
          errorMessage.includes("protocol error") ||
          errorMessage.includes("target closed") ||
          errorMessage.includes("connection closed")) {
        logger.error(`Session error detected for tenant ${tenantId}: ${errorMessage}`);
        // Aqui você pode adicionar lógica para reiniciar a sessão se necessário
      }

      logger.error(
        `Error message is (tenant: ${tenantId} | Ticket: ${ticketId})`
      );
      logger.error(`Error send message (id: ${idMessage})::${error}`);
    }
  }
};

export default SendMessagesSystemWbot;
