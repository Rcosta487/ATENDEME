import socketEmit from "../../helpers/socketEmit";
import Contact from "../../models/Contact";
import { logger } from "../../utils/logger";
import { retryDatabaseOperation } from "../../utils/retry";
import { UniqueConstraintError } from "sequelize";

interface ExtraInfo {
  name: string;
  value: string;
}

interface Request {
  name: string;
  number: string;
  isGroup: boolean;
  email?: string;
  profilePicUrl?: string;
  extraInfo?: ExtraInfo[];
  tenantId: string | number;
  pushname: string;
  isUser: boolean;
  isWAContact: boolean;
  telegramId?: string | number;
  instagramPK?: string | number;
  messengerId?: string | number;
  origem?: string;
}

const CreateOrUpdateContactService = async ({
  name,
  number: rawNumber,
  profilePicUrl,
  isGroup,
  tenantId,
  pushname,
  isUser,
  isWAContact,
  email = "",
  telegramId,
  instagramPK,
  messengerId,
  extraInfo = [],
  origem = "whatsapp"
}: Request): Promise<Contact> => {
  const number = isGroup
    ? String(rawNumber)
    : String(rawNumber).replace(/[^0-9]/g, "");

  // Log da operação
  logger.info({
    message: "Creating or updating contact",
    number,
    tenantId,
    origem,
    isGroup
  });

  try {
    let contact: Contact;

    // Usar findOrCreate para evitar race conditions
    if (origem === "whatsapp") {
      [contact] = await retryDatabaseOperation(async () => {
        return await Contact.findOrCreate({
          where: { number, tenantId },
          defaults: {
            name,
            number,
            profilePicUrl,
            email,
            isGroup,
            pushname,
            isUser,
            isWAContact,
            tenantId,
            telegramId,
            instagramPK,
            messengerId
          }
        });
      });
    } else if (origem === "telegram" && telegramId) {
      [contact] = await retryDatabaseOperation(async () => {
        return await Contact.findOrCreate({
          where: { telegramId, tenantId },
          defaults: {
            name,
            number,
            profilePicUrl,
            email,
            isGroup,
            pushname,
            isUser,
            isWAContact,
            tenantId,
            telegramId,
            instagramPK,
            messengerId
          }
        });
      });
    } else if (origem === "instagram" && instagramPK) {
      [contact] = await retryDatabaseOperation(async () => {
        return await Contact.findOrCreate({
          where: { instagramPK, tenantId },
          defaults: {
            name,
            number,
            profilePicUrl,
            email,
            isGroup,
            pushname,
            isUser,
            isWAContact,
            tenantId,
            telegramId,
            instagramPK,
            messengerId
          }
        });
      });
    } else if (origem === "messenger" && messengerId) {
      [contact] = await retryDatabaseOperation(async () => {
        return await Contact.findOrCreate({
          where: { messengerId, tenantId },
          defaults: {
            name,
            number,
            profilePicUrl,
            email,
            isGroup,
            pushname,
            isUser,
            isWAContact,
            tenantId,
            telegramId,
            instagramPK,
            messengerId
          }
        });
      });
    } else {
      // Fallback para casos onde não há identificador específico
      [contact] = await retryDatabaseOperation(async () => {
        return await Contact.findOrCreate({
          where: { number, tenantId },
          defaults: {
            name,
            number,
            profilePicUrl,
            email,
            isGroup,
            pushname,
            isUser,
            isWAContact,
            tenantId,
            telegramId,
            instagramPK,
            messengerId
          }
        });
      });
    }

    // Se o contato já existia, atualizar os dados
    if (!contact.isNewRecord) {
      await retryDatabaseOperation(async () => {
        await contact.update({
          name,
          profilePicUrl,
          pushname,
          isUser,
          isWAContact,
          telegramId,
          instagramPK,
          messengerId,
          email
        });
      });
    }

    // Processar extraInfo se fornecido
    if (extraInfo && extraInfo.length > 0) {
      await retryDatabaseOperation(async () => {
        await Promise.all(
          extraInfo.map(async info => {
            await contact.$create("extraInfo", {
              name: info.name,
              value: info.value
            });
          })
        );
      });
    }

    // Emitir evento via socket
    socketEmit({
      tenantId,
      type: "contact:update",
      payload: contact
    });

    logger.info({
      message: "Contact created or updated successfully",
      contactId: contact.id,
      number,
      tenantId
    });

    return contact;

  } catch (error) {
    logger.error({
      message: "Error creating or updating contact",
      error: error.message,
      number,
      tenantId,
      origem,
      stack: error.stack
    });

    // Se for erro de constraint única, tentar buscar o contato existente
    if (error instanceof UniqueConstraintError) {
      logger.warn({
        message: "Unique constraint violation, attempting to find existing contact",
        number,
        tenantId
      });

      try {
        const existingContact = await Contact.findOne({
          where: { number, tenantId }
        });

        if (existingContact) {
          logger.info({
            message: "Found existing contact, updating",
            contactId: existingContact.id,
            number,
            tenantId
          });

          await existingContact.update({
            name,
            profilePicUrl,
            pushname,
            isUser,
            isWAContact,
            telegramId,
            instagramPK,
            messengerId,
            email
          });

          socketEmit({
            tenantId,
            type: "contact:update",
            payload: existingContact
          });

          return existingContact;
        }
      } catch (findError) {
        logger.error({
          message: "Error finding existing contact after constraint violation",
          error: findError.message,
          number,
          tenantId
        });
      }
    }

    throw error;
  }
};

export default CreateOrUpdateContactService;
