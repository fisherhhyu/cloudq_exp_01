const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const logFile = path.join(logDir, 'app.log');
const logStream = fs.createWriteStream(logFile, { flags: 'a' });

function formatTime() {
  return new Date().toISOString();
}

function writeLine(level, msg) {
  const line = `${formatTime()} [${level}] ${msg}\n`;
  logStream.write(line);
  process.stdout.write(line);
}

const logger = {
  info(msg)  { writeLine('INFO',  msg); },
  error(msg) { writeLine('ERROR', msg); },
  warn(msg)  { writeLine('WARN',  msg); }
};

module.exports = logger;
