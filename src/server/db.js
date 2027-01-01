// Database connection. Every query uses ? placeholders (prepared statements).
import fs from 'fs';
import mysql from 'mysql2/promise';

const config = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
};
const database = process.env.MYSQL_DATABASE || 'chat_app';

const pool = mysql.createPool({ ...config, database, charset: 'utf8mb4', decimalNumbers: true });

// SELECT returns the rows; INSERT/UPDATE/DELETE return { insertId, affectedRows }
export async function query(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0];
}

export async function initDb() {
  const connection = await mysql.createConnection({ ...config, multipleStatements: true });
  const name = mysql.escapeId(database);
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${name} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
  await connection.query(`USE ${name}`);
  await connection.query(fs.readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));
  await connection.end();
}
