#!/bin/bash
# AS UserData startup script for tech-blog
# This script runs on new instances launched by Auto Scaling

set -e

LOG="/var/log/tech-blog-startup.log"
exec >> "$LOG" 2>&1
echo "=== tech-blog startup $(date) ==="

# Ensure dependencies are installed
cd /opt/tech-blog
if [ ! -d node_modules ]; then
  echo "Installing npm dependencies..."
  npm install --production
fi

# Start services
echo "Starting nginx..."
systemctl start nginx

echo "Starting tech-blog..."
systemctl start tech-blog

# Health check
sleep 3
if curl -sf http://127.0.0.1:3000/health > /dev/null; then
  echo "Health check passed"
else
  echo "Health check failed, retrying in 5s..."
  sleep 5
  curl -sf http://127.0.0.1:3000/health > /dev/null && echo "Health check passed on retry" || echo "Health check failed"
fi

echo "=== startup complete ==="
