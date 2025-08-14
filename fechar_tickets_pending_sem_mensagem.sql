UPDATE "Tickets"
SET status = 'closed', "updatedAt" = NOW()
WHERE status = 'pending'
  AND ("lastMessage" IS NULL OR "lastMessage" = ''); 