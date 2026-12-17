# Daily PostgreSQL backup procedure

## Local / single-server

1. Prefer a scheduled job (Windows Task Scheduler or cron) at a quiet hour (e.g. 02:00 Asia/Karachi).
2. Dump the database:

```bash
pg_dump -h 127.0.0.1 -U postgres -d e_wakeel_db -F c -f e_wakeel_$(date +%Y%m%d).dump
```

Windows PowerShell example:

```powershell
$stamp = Get-Date -Format "yyyyMMdd"
pg_dump -h 127.0.0.1 -U postgres -d e_wakeel_db -F c -f "C:\backups\e_wakeel_$stamp.dump"
```

3. Keep at least **7 daily** and **4 weekly** copies off-machine (object storage or another disk).
4. Test restore monthly:

```bash
pg_restore -h 127.0.0.1 -U postgres -d e_wakeel_db_restore --clean --if-exists e_wakeel_YYYYMMDD.dump
```

## Docker Compose

```bash
docker compose exec db pg_dump -U postgres e_wakeel_db -F c -f /tmp/e_wakeel.dump
docker compose cp db:/tmp/e_wakeel.dump ./backups/
```

## Notes

- Never commit dump files to git.
- Rotate `POSTGRES_PASSWORD` after any suspected exposure and re-encrypt backup archives if used.
- Application media uploads are out of Phase 1; DB dump is the full Phase 1 recovery unit.
