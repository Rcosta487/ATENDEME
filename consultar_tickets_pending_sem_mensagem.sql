SELECT id, status, lastMessage, createdAt, updatedAt, contactId, userId, queueId
FROM "Tickets"
WHERE status = 'pending'
  AND (lastMessage IS NULL OR lastMessage = ''); 