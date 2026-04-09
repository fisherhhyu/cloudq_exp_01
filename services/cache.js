const Redis = require('ioredis');
const config = require('../config');
const logger = require('./logger');

const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  retryStrategy(times) {
    return Math.min(times * 200, 5000);
  }
});

redis.on('error', (err) => {
  logger.error(`Redis connection error: ${err.message}`);
});

const cache = {
  async get(key) {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  },

  async set(key, value, ttlSeconds = 300) {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  },

  async del(pattern) {
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(...keys);
  },

  async flush() {
    await this.del('blog:*');
  }
};

module.exports = { cache, redis };
