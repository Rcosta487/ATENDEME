INSERT INTO "LogTickets" ("ticketId", type, "createdAt", "updatedAt")
SELECT id, 'chat_seen', NOW(), NOW()
FROM "Tickets"
WHERE status = 'closed'
  AND ("lastMessage" IS NULL OR "lastMessage" = ''); 