const { Sequelize } = require('sequelize');

const dbConfig = {
  dialect: 'postgres',
  host: 'localhost',
  port: '5432',
  database: 'izing20',
  username: 'postgres',
  password: 'izing@2024',
  logging: false
};

const sequelize = new Sequelize(dbConfig);

async function checkDatabase() {
  try {
    console.log('🔍 Verificando conexão com banco...');
    await sequelize.authenticate();
    console.log('✅ Conexão OK!');
    
    console.log('\n📊 Verificando tabelas...');
    const tables = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    console.log('Tabelas encontradas:', tables[0].map(t => t.table_name));
    
    console.log('\n👥 Verificando usuários...');
    const users = await sequelize.query(`
      SELECT id, name, email, profile, "tenantId", status
      FROM "Users" 
      ORDER BY id 
      LIMIT 10
    `);
    console.log('Usuários:', users[0]);
    
    console.log('\n🏢 Verificando tenants...');
    const tenants = await sequelize.query(`
      SELECT id, name, status
      FROM "Tenants" 
      ORDER BY id
    `);
    console.log('Tenants:', tenants[0]);
    
    console.log('\n📋 Verificando tickets...');
    const tickets = await sequelize.query(`
      SELECT id, status, "contactId", "userId", "tenantId"
      FROM "Tickets" 
      ORDER BY id DESC 
      LIMIT 5
    `);
    console.log('Tickets:', tickets[0]);
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

checkDatabase(); 