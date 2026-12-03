# Database backup and restore

Nightly backups are produced by `.github/workflows/db-backup.yml`. The workflow only reads the database (`pg_dump`). It never runs migrations and never writes to production.

## Secrets

Add these in GitHub → Settings → Secrets and variables → Actions. Do not commit the values.

| Secret | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_DB_URL` | Yes, or the job skips | Postgres connection URI for the project being backed up. Supabase → Project Settings → Database → Connection string (URI). Use the session pooler or direct connection, and include the password. |
| `BACKUP_PASSPHRASE` | Yes, or the job skips | Passphrase for AES-256 encryption. Store it in a password manager. A dump cannot be restored without it. |

If `SUPABASE_DB_URL` is missing, the workflow logs that and exits successfully. If the URL is set but `BACKUP_PASSPHRASE` is missing, the workflow also skips, so it never uploads an unencrypted dump.

## What is stored

Each run uploads one file, `kindly-<UTC timestamp>.dump.enc`, as a private GitHub Actions artifact on this repository. Retention is 14 days. Artifacts are visible to people who can read the repository’s Actions runs. They are not published to the website.

Optional later step: copy the same encrypted file to a private bucket (for example a private Supabase Storage bucket or S3 with no public ACL). That is not wired up. Do not point it at a public bucket.

## Restore into a staging project

Restore only into an empty staging Supabase project. Do not run this against production.

1. Download the artifact from the Actions run.
2. Decrypt it. You need the same `BACKUP_PASSPHRASE`:

   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE \
     -in kindly-YYYYMMDDTHHMMSSZ.dump.enc \
     -out kindly.dump
   ```

3. Restore into the **staging** database URL:

   ```bash
   pg_restore --no-owner --no-acl --clean --if-exists \
     --dbname "$STAGING_DB_URL" kindly.dump
   ```

4. In the staging project, confirm the app can sign in and read an event. Point a local backend at the staging URL only. Do not reuse production service-role keys in a laptop `.env` that you might commit.

`--clean` drops objects in the target before recreating them. That is why the target must be staging.

## Rollback

Delete `.github/workflows/db-backup.yml` and this file. Existing artifacts expire after 14 days, or delete a run’s artifact from the Actions UI. Nothing in the database changes when this workflow is removed.
