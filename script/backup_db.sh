#!/usr/bin/env bash
# Ежедневная резервная копия базы iwlbot.
# Запускать от root (cron). Копии хранятся 14 дней, старые удаляются сами.
set -euo pipefail

DB_NAME="iwlbot"
BACKUP_DIR="/var/backups/iwlbot"
KEEP_DAYS=14

umask 077
mkdir -p "$BACKUP_DIR"

FILE="$BACKUP_DIR/${DB_NAME}_$(date +%F_%H%M).sql.gz"

# Пишем во временный файл: если pg_dump упадёт, битая копия не попадёт в список.
sudo -u postgres pg_dump "$DB_NAME" | gzip > "$FILE.tmp"

if [ ! -s "$FILE.tmp" ]; then
  echo "[$(date)] ОШИБКА: копия пустая, удаляю" >&2
  rm -f "$FILE.tmp"
  exit 1
fi

mv "$FILE.tmp" "$FILE"
echo "[$(date)] OK: $FILE ($(du -h "$FILE" | cut -f1))"

# Удаляем копии старше KEEP_DAYS дней
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -mtime +"$KEEP_DAYS" -delete
