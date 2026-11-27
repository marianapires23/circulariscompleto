require('dotenv').config();
const { neon } = require('@neondatabase/serverless');

// Instancia a função do Neon
const sql = neon(process.env.DATABASE_URL);

module.exports = sql;