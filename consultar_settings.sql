SELECT 
  id, 
  key, 
  value, 
  tenantId, 
  createdAt, 
  updatedAt
FROM 
  "Settings"
ORDER BY 
  tenantId, key; 