const { Sequelize } = require('sequelize');

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: 'localhost',
  port: '5432',
  database: 'izing20',
  username: 'postgres',
  password: 'izing@2024',
  logging: false
});

async function testUser() {
  try {
    console.log('🔍 Testando conexão...');
    await sequelize.authenticate();
    console.log('✅ Conexão OK!');
    
    console.log('\n👥 Verificando usuário ID 61...');
    const user = await sequelize.query(`
      SELECT id, name, email, profile, "tenantId", status
      FROM "Users" 
      WHERE id = 61
    `);
    
    if (user[0].length > 0) {
      console.log('✅ Usuário 61 encontrado:', user[0][0]);
    } else {
      console.log('❌ Usuário 61 NÃO encontrado!');
      
      console.log('\n📊 Listando todos os usuários...');
      const allUsers = await sequelize.query(`
        SELECT id, name, email, profile, "tenantId"
        FROM "Users" 
        ORDER BY id
        LIMIT 10
      `);
      console.log('Usuários disponíveis:', allUsers[0]);
    }
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

testUser(); 