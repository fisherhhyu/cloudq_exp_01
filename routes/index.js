const express = require('express');
const { Article, pool } = require('../models/article');
const { cache } = require('../services/cache');
const { crawlArticles } = require('../services/crawler');
const config = require('../config');
const logger = require('../services/logger');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// 文章列表页
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const cacheKey = `blog:list:page:${page}`;

    let data = await cache.get(cacheKey);
    if (!data) {
      data = await Article.list(page);
      await cache.set(cacheKey, data, 300);
    }

    res.render('index', {
      articles: data.articles,
      pagination: {
        page: data.page,
        totalPages: data.totalPages,
        total: data.total
      }
    });
  } catch (err) {
    logger.error(`Error loading article list: ${err.message}`);
    res.status(500).render('index', { articles: [], pagination: { page: 1, totalPages: 0, total: 0 }, error: '加载文章失败' });
  }
});

// 文章详情页
router.get('/article/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (!id) return res.redirect('/');

    const cacheKey = `blog:article:${id}`;
    let article = await cache.get(cacheKey);
    if (!article) {
      article = await Article.getById(id);
      if (article) await cache.set(cacheKey, article, 600);
    }

    if (!article) return res.status(404).render('article', { article: null });
    res.render('article', { article });
  } catch (err) {
    logger.error(`Error loading article: ${err.message}`);
    res.status(500).render('article', { article: null, error: '加载文章失败' });
  }
});

// 手动触发爬虫
router.get('/api/crawl', async (req, res) => {
  try {
    await crawlArticles();
    res.json({ success: true, message: '爬取完成' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 代码同步：从 MySQL 拉取最新代码并重启
router.get('/api/sync', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT name, content FROM code_sync');
    const updated = [];
    for (const row of rows) {
      const filePath = path.join(__dirname, '..', row.name);
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(filePath, row.content, 'utf8');
      updated.push(row.name);
    }
    res.json({ success: true, updated, message: 'Synced. Restarting...' });
    // Restart process after response
    setTimeout(() => process.exit(0), 500);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 健康检查
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
