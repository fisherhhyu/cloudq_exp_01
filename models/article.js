const mysql = require('mysql2/promise');
const config = require('../config');

const pool = mysql.createPool(config.mysql);

const Article = {
  async list(page = 1, pageSize = config.app.pageSize) {
    const offset = (page - 1) * pageSize;
    const [rows] = await pool.query(
      'SELECT id, title, summary, cover_url, category, author, published_at FROM articles ORDER BY published_at DESC LIMIT ? OFFSET ?',
      [pageSize, offset]
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM articles');
    return { articles: rows, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  },

  async getById(id) {
    const [rows] = await pool.query('SELECT * FROM articles WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async upsertBySourceUrl(article) {
    const sql = `INSERT INTO articles (title, summary, content, cover_url, source_url, category, author, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE title=VALUES(title), summary=VALUES(summary), content=VALUES(content),
        cover_url=VALUES(cover_url), category=VALUES(category), author=VALUES(author), published_at=VALUES(published_at)`;
    const [result] = await pool.query(sql, [
      article.title, article.summary, article.content, article.cover_url,
      article.source_url, article.category, article.author || '腾讯云智能顾问', article.published_at
    ]);
    return result;
  },

  async insertBatch(articles) {
    if (!articles.length) return;
    const sql = `INSERT INTO articles (title, summary, content, cover_url, source_url, category, author, published_at)
      VALUES ?`;
    const values = articles.map(a => [
      a.title, a.summary, a.content, a.cover_url,
      a.source_url, a.category, a.author || '腾讯云智能顾问', a.published_at
    ]);
    const [result] = await pool.query(sql, [values]);
    return result;
  }
};

module.exports = { Article, pool };
