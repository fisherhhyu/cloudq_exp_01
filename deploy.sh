#!/bin/bash
# deploy.sh — Deploy tech-blog to all instances (local + remote)
# Usage: ./deploy.sh [ip1 ip2 ...]
# Without arguments: deploy to local + auto-discover reachable instances

set -e

REPO_DIR="/opt/tech-blog-repo"
SSH_KEY="$HOME/.ssh/id_ed25519"
SSH_OPTS="-o StrictHostKeyChecking=no -o ConnectTimeout=5"
REMOTE_DIR="/opt/tech-blog"
LOCAL_DIR="/opt/tech-blog"

# Add your instance IPs here
KNOWN_INSTANCE_IPS="192.168.1.10 192.168.1.11"

RSYNC_EXCLUDES="--exclude=node_modules --exclude=.env --exclude=logs/*.log --exclude=public/images/* --exclude=.git --exclude=deploy.sh"

FAIL=0

# === 1. Sync to local ===
echo "--- Deploying to LOCAL ---"
rsync -avz --delete \
  $RSYNC_EXCLUDES \
  "$REPO_DIR/" "$LOCAL_DIR/" 2>&1

systemctl restart tech-blog 2>&1
sleep 2
if curl -sf http://127.0.0.1:80/health > /dev/null 2>&1; then
  echo "  ✓ LOCAL: deploy OK, health check passed"
else
  echo "  ✗ LOCAL: deploy done but health check failed"
  FAIL=1
fi
echo ""

# === 2. Sync to remote instances ===
if [ $# -gt 0 ]; then
  INSTANCES="$@"
else
  FOUND_IPS=""
  for ip in $KNOWN_INSTANCE_IPS; do
    if ssh -i "$SSH_KEY" $SSH_OPTS root@$ip 'echo ok' 2>/dev/null; then
      FOUND_IPS="$FOUND_IPS $ip"
    fi
  done
  INSTANCES="$FOUND_IPS"
fi

if [ -n "$INSTANCES" ]; then
  echo "Deploying to remote instances:$INSTANCES"
  echo ""

  for ip in $INSTANCES; do
    echo "--- Deploying to $ip ---"

    rsync -avz --delete \
      $RSYNC_EXCLUDES \
      -e "ssh -i $SSH_KEY $SSH_OPTS" \
      "$REPO_DIR/" "root@$ip:$REMOTE_DIR/" 2>&1

    if [ $? -ne 0 ]; then
      echo "ERROR: rsync failed for $ip"
      FAIL=1
      continue
    fi

    ssh -i "$SSH_KEY" $SSH_OPTS root@$ip \
      'export PATH=/usr/local/node/bin:$PATH && cd /opt/tech-blog && systemctl restart tech-blog' 2>&1

    sleep 2
    if ssh -i "$SSH_KEY" $SSH_OPTS root@$ip 'curl -sf http://127.0.0.1:3000/health' 2>/dev/null; then
      echo "  ✓ $ip: deploy OK, health check passed"
    else
      echo "  ✗ $ip: deploy done but health check failed"
      FAIL=1
    fi
    echo ""
  done
else
  echo "No remote instances found, local-only deploy."
fi

if [ $FAIL -eq 0 ]; then
  echo "=== All deployments successful ==="
else
  echo "=== Deploy completed with errors ==="
  exit 1
fi
