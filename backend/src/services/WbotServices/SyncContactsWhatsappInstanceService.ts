import { QueryTypes } from "sequelize";
import { getWbot } from "../../libs/wbot";
import Contact from "../../models/Contact";
import AppError from "../../errors/AppError";
import { logger } from "../../utils/logger";
import { retryDatabaseOperation } from "../../utils/retry";

const SyncContactsWhatsappInstanceService = async (
  whatsappId: number,
  tenantId: number
): Promise<void> => {
  const wbot = getWbot(whatsappId);

  let contacts;

  try {
    contacts = await wbot.getContacts();
  } catch (err) {
    logger.error({
      message: "Could not get whatsapp contacts from phone",
      error: err.message,
      whatsappId,
      tenantId
    });
    throw new AppError("ERR_CONTACTS_NOT_EXISTS_WHATSAPP", 404);
  }

  if (!contacts) {
    throw new AppError("ERR_CONTACTS_NOT_EXISTS_WHATSAPP", 404);
  }

  try {
    // eslint-disable-next-line @typescript-eslint/ban-types
    const dataArray: object[] = [];
    
    await Promise.all(
      contacts.map(async ({ name, pushname, number, isGroup, id }) => {
        if ((name || pushname) && !isGroup && id.server !== "lid") {
          const contactObj = { 
            name: name || pushname, 
            number, 
            tenantId 
          };
          dataArray.push(contactObj);
        }
      })
    );

    if (dataArray.length) {
      logger.info({
        message: "Syncing contacts from WhatsApp",
        contactCount: dataArray.length,
        whatsappId,
        tenantId
      });

      await retryDatabaseOperation(async () => {
        const d = new Date().toJSON();
        const query = `INSERT INTO "Contacts" (number, name, "tenantId", "createdAt", "updatedAt") VALUES
          ${dataArray
            .map((e: any) => {
              const cleanedName = e.name.replace(/[^a-zA-Z0-9 ]+/g, '');
              return `('${e.number}',
              '${cleanedName}',
              '${e.tenantId}',
              '${d}'::timestamp,
              '${d}'::timestamp)`;
            })
            .join(",")}
          ON CONFLICT (number, "tenantId") DO NOTHING`;

        await Contact.sequelize?.query(query, {
          type: QueryTypes.INSERT
        });
      });

      logger.info({
        message: "Contacts synced successfully",
        contactCount: dataArray.length,
        whatsappId,
        tenantId
      });
    } else {
      logger.info({
        message: "No contacts to sync",
        whatsappId,
        tenantId
      });
    }
  } catch (error) {
    logger.error({
      message: "Error syncing contacts",
      error: error.message,
      whatsappId,
      tenantId,
      stack: error.stack
    });
    throw new AppError("ERR_SYNCING_CONTACTS", 500);
  }
};

export default SyncContactsWhatsappInstanceService;
