#!/bin/bash

# Configurações do banco
DB_NAME="izing20"
DB_USER="postgres"
DB_PASSWORD="izing@2024"
DB_HOST="localhost"

# Definir a senha como variável de ambiente
export PGPASSWORD="$DB_PASSWORD"

echo "=== Script de Atualização de Tickets ==="
echo "Procurando tickets com mensagens específicas do assistente virtual..."

# Query para buscar tickets que atendem aos critérios
SEARCH_QUERY="SELECT Id, \"lastMessage\" FROM \"Tickets\" WHERE status <> 'closed' AND (\"lastMessage\" ILIKE '%Aqui é o Luca, assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ%' OR \"lastMessage\" ILIKE '%Eu sou o assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ e tenho uma mensagem para você!%');"

echo "Executando busca..."
TICKETS_FOUND=$(psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -t -c "$SEARCH_QUERY")

if [ -z "$TICKETS_FOUND" ]; then
    echo "Nenhum ticket encontrado com as mensagens especificadas."
    exit 0
fi

echo "Tickets encontrados:"
echo "$TICKETS_FOUND"
echo ""

# Perguntar confirmação antes de fazer o update
read -p "Deseja continuar com a atualização destes tickets para status 'closed'? (s/N): " CONFIRM

if [[ ! "$CONFIRM" =~ ^[Ss]$ ]]; then
    echo "Operação cancelada."
    exit 0
fi

echo "Executando atualização..."

# Query de atualização
UPDATE_QUERY="UPDATE \"Tickets\" SET status = 'closed' WHERE status <> 'closed' AND (\"lastMessage\" ILIKE '%Aqui é o Luca, assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ%' OR \"lastMessage\" ILIKE '%Eu sou o assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ e tenho uma mensagem para você!%');"

# Executar a atualização e capturar o resultado
RESULT=$(psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -c "$UPDATE_QUERY")

echo "Resultado da atualização:"
echo "$RESULT"

# Verificar quantos registros foram atualizados
UPDATED_COUNT=$(echo "$RESULT" | grep "UPDATE" | awk '{print $2}')

if [ ! -z "$UPDATED_COUNT" ] && [ "$UPDATED_COUNT" -gt 0 ]; then
    echo "✅ Sucesso! $UPDATED_COUNT ticket(s) atualizado(s) para status 'closed'."
    
    echo ""
    echo "=== Conferência dos tickets alterados ==="
    echo "ID e lastMessage dos tickets que foram fechados:"
    
    # Query para mostrar os tickets que foram alterados (agora estão com status 'closed')
    VERIFICATION_QUERY="SELECT Id, \"lastMessage\" FROM \"Tickets\" WHERE status = 'closed' AND (\"lastMessage\" ILIKE '%Aqui é o Luca, assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ%' OR \"lastMessage\" ILIKE '%Eu sou o assistente virtual do Conselho Regional de Contabilidade do RJ - CRCRJ e tenho uma mensagem para você!%') ORDER BY Id;"
    
    psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -c "$VERIFICATION_QUERY"
    
else
    echo "❌ Nenhum ticket foi atualizado."
fi

echo ""
echo "=== Verificação final ==="
echo "Tickets restantes com status diferente de 'closed':"
psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -c "SELECT COUNT(*) as total_abertos FROM \"Tickets\" WHERE status <> 'closed';"

# Limpar a variável de senha
unset PGPASSWORD