const { Sequelize } = require('sequelize');

// Configurações do banco
const dbConfig = {
  dialect: 'postgres',
  host: 'localhost',
  port: '5432',
  database: 'izing20',
  username: 'postgres',
  password: 'izing@2024',
  logging: console.log,
  dialectOptions: {
    connect_timeout: 60000
  }
};

console.log('🔍 Testando conexão com PostgreSQL...');
console.log('📋 Configurações:', {
  host: dbConfig.host,
  port: dbConfig.port,
  database: dbConfig.database,
  username: dbConfig.username
});

const sequelize = new Sequelize(dbConfig);

async function testConnection() {
  try {
    console.log('🔐 Tentando conectar...');
    await sequelize.authenticate();
    console.log('✅ Conexão estabelecida com sucesso!');
    
    console.log('📊 Testando query simples...');
    const result = await sequelize.query('SELECT version() as version');
    console.log('✅ Query executada com sucesso:', result[0][0].version);
    
    console.log('📋 Testando listagem de tabelas...');
    const tables = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    console.log('✅ Tabelas encontradas:', tables[0].map(t => t.table_name));
    
  } catch (error) {
    console.error('❌ Erro na conexão:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      syscall: error.syscall,
      address: error.address,
      port: error.port
    });
  } finally {
    await sequelize.close();
    console.log('🔌 Conexão fechada');
  }
}

testConnection(); 