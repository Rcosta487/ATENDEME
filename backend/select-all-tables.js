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

async function selectAllTables() {
  try {
    console.log('🔍 Buscando todas as tabelas do schema public...');
    const tablesResult = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    const tables = tablesResult[0].map(t => t.table_name);
    console.log('Tabelas encontradas:', tables);

    for (const table of tables) {
      try {
        const rows = await sequelize.query(`SELECT * FROM "${table}" LIMIT 10`);
        console.log(`\n📋 Tabela: ${table} (${rows[0].length} linhas)`);
        if (rows[0].length > 0) {
          console.table(rows[0]);
        } else {
          console.log('Tabela vazia.');
        }
      } catch (err) {
        console.error(`Erro ao consultar tabela ${table}:`, err.message);
      }
    }
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

selectAllTables(); 