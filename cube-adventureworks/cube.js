// Cube.js configuration for AdventureWorks Semantic Model
// Configured to use PostgreSQL (Supabase Local)
require('dotenv').config();

const PostgresDriver = require('@cubejs-backend/postgres-driver');

module.exports = {
  dbType: 'postgres',
  driverFactory: () => {
    return new PostgresDriver({
      host: process.env.CUBEJS_DB_HOST || '127.0.0.1',
      port: parseInt(process.env.CUBEJS_DB_PORT, 10) || 54322,
      database: process.env.CUBEJS_DB_NAME || 'postgres',
      user: process.env.CUBEJS_DB_USER || 'postgres',
      password: process.env.CUBEJS_DB_PASS || 'postgres',
    });
  },
  apiSecret: process.env.CUBEJS_API_SECRET || 'adventureworks-secret-key',
  scheduledRefreshContexts: async () => [{}],

  // Schema path for YAML models
  schemaPath: 'model',

  // Development settings
  devServer: true,

  // Telemetry disabled
  telemetry: false,
};
