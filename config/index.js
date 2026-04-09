module.exports = {
  mysql: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'tech_blog',
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_POOL_LIMIT) || 10,
    charset: 'utf8mb4'
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT) || 6379
  },
  cos: {
    secretId: process.env.COS_SECRET_ID || '',
    secretKey: process.env.COS_SECRET_KEY || '',
    bucket: process.env.COS_BUCKET || 'your-bucket-name',
    region: process.env.COS_REGION || 'ap-guangzhou',
    prefix: process.env.COS_PREFIX || 'blog/images/'
  },
  app: {
    port: parseInt(process.env.APP_PORT) || 3000,
    pageSize: 12
  },
  crawl: {
    sourceUrl: 'https://advisor.cloud.tencent.com'
  }
};
