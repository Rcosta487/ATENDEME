INSERT INTO public."Settings" ("key", value, "createdAt", "updatedAt", "tenantId") VALUES
('userCreation', 'disabled', NOW(), NOW(), 1),
('NotViewTicketsQueueUndefined', 'disabled', NOW(), NOW(), 1),
('NotViewTicketsChatBot', 'disabled', NOW(), NOW(), 1),
('DirectTicketsToWallets', 'disabled', NOW(), NOW(), 1),
('NotViewAssignedTickets', 'disabled', NOW(), NOW(), 1),
('botTicketActive', '3', NOW(), NOW(), 1),
('ignoreGroupMsg', 'enabled', NOW(), NOW(), 1),
('rejectCalls', 'disabled', NOW(), NOW(), 1),
('callRejectMessage', 'As chamadas de voz e vídeo estão desabilitas para esse WhatsApp, favor enviar uma mensagem de texto.', NOW(), NOW(), 1),
('hubToken', 'disabled', NOW(), NOW(), 1); 