#!/bin/sh
# Daily backup of the core database (deck slide 23: back up the database regularly). Keeps seven days.
# Cron on the STB:  0 3 * * * sh /www/apps/avela/infra/stb/backup.sh >> /var/log/avela-backup.log 2>&1
# SQLite's backup API copies a consistent snapshot while the core keeps writing.
set -eu
cd "$(dirname "$0")"
dest=/root/avela-backups
file="$dest/avela-$(date +%Y%m%d).db"
mkdir -p "$dest"
docker compose exec -T core python -c "import sqlite3; sqlite3.connect('/data/avela.db').backup(sqlite3.connect('/data/backup.db'))"
docker compose cp core:/data/backup.db "$file"
find "$dest" -name 'avela-*.db' -mtime +7 -delete
echo "$(date -Iseconds) backup ok: $file"
