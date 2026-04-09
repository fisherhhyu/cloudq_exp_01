const express = require('express');
const path = require('path');
const config = require('./config');
const routes = require('./routes');
const logger = require('./services/logger');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use('/public', express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));

app.use('/', routes);

app.listen(config.app.port, '0.0.0.0', () => {
  logger.info(`Server running on port ${config.app.port}`);
});
