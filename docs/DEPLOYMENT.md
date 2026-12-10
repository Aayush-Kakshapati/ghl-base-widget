# Deploying to AWS (Ubuntu + Nginx)

Target domain: `google-review-glh.entanglecommerce.com`

Stack on the server:

```
Internet ─► Nginx :443 (TLS, Let's Encrypt)
              ├─ /static/   → /var/www/google-review-ghl/assets/        (collectstatic output, incl. React build)
              ├─ /widget/   → /var/www/google-review-ghl/web-widget-app/dist/  (HighLevel widget builder)
              └─ /          → Gunicorn (unix socket) → Django
Celery worker ─► Redis (broker + Django cache)
Django ─► PostgreSQL
```

Paths below assume the app lives in `/var/www/google-review-ghl` and runs as the `ubuntu` user.

---

## 1. AWS setup

1. Launch an EC2 instance with **Ubuntu 24.04 LTS** (ships Python 3.12, which the project uses). `t3.small` or larger; the frontend build needs ~2 GB RAM (add swap on smaller instances).
2. Attach an **Elastic IP** so the address survives restarts.
3. Security group inbound rules: `22` (your IP only), `80` and `443` (0.0.0.0/0, ::/0).
4. In the DNS for `entanglecommerce.com`, add an **A record**: `google-review-glh` → the Elastic IP.
   Check with `dig +short google-review-glh.entanglecommerce.com` before running certbot.

> The subdomain is spelled `glh` here; make sure it matches the DNS record exactly (not `ghl`).

## 2. System packages

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3.12-venv python3-dev build-essential libpq-dev \
  nginx redis-server postgresql postgresql-contrib git \
  certbot python3-certbot-nginx

# Node 22 (Vite 7/8 need Node >= 20.19)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g yarn

sudo systemctl enable --now redis-server postgresql nginx
```

## 3. PostgreSQL

Skip if you use RDS (then just put the RDS host in `DB_HOST`).

```bash
sudo -u postgres psql <<'SQL'
CREATE DATABASE ghl_google_reviews;
CREATE USER ghl_app WITH PASSWORD 'CHANGE_ME_STRONG_PASSWORD';
ALTER DATABASE ghl_google_reviews OWNER TO ghl_app;
SQL
```

## 4. Get the code

```bash
sudo mkdir -p /var/www/google-review-ghl
sudo chown ubuntu:www-data /var/www/google-review-ghl
cd /var/www/google-review-ghl
git clone <repo-url> .
git checkout main   # or the branch you deploy

python3.12 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -r requirements.txt

mkdir -p logs/core logs/requests
```

## 5. Backend `.env`

Create `/var/www/google-review-ghl/.env` (never commit it):

```ini
DEBUG=False
APP_NAME="Google Reviews"
SECRET_KEY=<generate: python3 -c "import secrets;print(secrets.token_urlsafe(64))">
BASE_URL=https://google-review-glh.entanglecommerce.com
VITE_DEV_SERVER_URL=

DATABASE=postgres
DB_NAME=ghl_google_reviews
DB_USER=ghl_app
DB_PASSWORD=CHANGE_ME_STRONG_PASSWORD
DB_HOST=localhost
DB_PORT=5432

GHL_API_DOMAIN=https://services.leadconnectorhq.com
GHL_API_VERSION=v3
GHL_REDIRECT_URI=https://google-review-glh.entanglecommerce.com/authorize-handler/
GHL_CLIENT_ID=...
GHL_CLIENT_SECRET=...
GHL_SSO_KEY=...
GHL_SCOPES="users.readonly locations.readonly"

REDIS_URL=127.0.0.1
REDIS_PORT=6379

SERPER_API_KEY=...
SERPER_PLACES_URL=...
SERPER_REVIEW_URL=...

# plus EMAIL_*, AWS_*, STRIPE_*, GOOGLE_CHAT_SPACE_WEBHOOK_URL, GHL_WEBHOOK_URL
```

```bash
chmod 640 .env
```

## 6. Production settings

`base/settings.py` reads these from `.env` (already wired up):

```ini
ALLOWED_HOSTS=google-review-glh.entanglecommerce.com
LOG_VIEWER_USERNAME=<pick one>
LOG_VIEWER_PASSWORD=<strong password>
```

- `ALLOWED_HOSTS` must include the domain, otherwise Django returns `400 Bad Request`.
- `SECURE_PROXY_SSL_HEADER` trusts Nginx's `X-Forwarded-Proto`, and with `DEBUG=False` session/CSRF cookies are `Secure`.
- `CSRF_TRUSTED_ORIGINS` already covers `https://*.entanglecommerce.com`.

## 7. Build the frontends

### React app (served by Django from `static/react`)

`frontend/.env.production` (committed) already points at the domain:

```ini
VITE_APP_ENV="prod"
VITE_APP_NAME="Google Reviews"
VITE_APP_URL="https://google-review-glh.entanglecommerce.com"
VITE_API_BASE_URL="${VITE_APP_URL}/api/v1"
VITE_LOGROCKET_ID=""
VITE_CRISP_WEBSITE_ID=""
```

```bash
cd /var/www/google-review-ghl/frontend
yarn install --frozen-lockfile
yarn build          # outputs to ../static/react (incl. .vite/manifest.json)
```

### HighLevel widget builder (`web-widget-app`)

`web-widget-app/.env.production` (committed) sets the production API:

```ini
VITE_APP_URL="https://google-review-glh.entanglecommerce.com"
VITE_API_BASE_URL="${VITE_APP_URL}/api/v1"
```

```bash
cd /var/www/google-review-ghl/web-widget-app
npm ci
npm run build       # outputs to dist/, served by Nginx at /widget/
```

> Low-memory instance? Build both locally and `rsync` `static/react/` and `web-widget-app/dist/` to the server instead.

## 8. Django setup

```bash
cd /var/www/google-review-ghl
.venv/bin/python manage.py check --deploy
.venv/bin/python manage.py migrate
.venv/bin/python manage.py collectstatic --noinput   # → assets/ (includes assets/react/)
.venv/bin/python manage.py seed_plans
.venv/bin/python manage.py createsuperuser
```

## 9. Gunicorn (systemd)

`/etc/systemd/system/google-review-ghl.service`:

```ini
[Unit]
Description=Google Review GHL (gunicorn)
After=network.target postgresql.service redis-server.service

[Service]
User=ubuntu
Group=www-data
WorkingDirectory=/var/www/google-review-ghl
RuntimeDirectory=google-review-ghl
ExecStart=/var/www/google-review-ghl/.venv/bin/gunicorn base.wsgi:application \
    --bind unix:/run/google-review-ghl/gunicorn.sock \
    --workers 3 --timeout 120 \
    --access-logfile - --error-logfile -
Restart=always

[Install]
WantedBy=multi-user.target
```

## 10. Celery worker (systemd)

The `make worker` command uses `watchfiles` (auto-reload) and `--pool=solo` (macOS workaround); neither belongs in production.

`/etc/systemd/system/google-review-ghl-celery.service`:

```ini
[Unit]
Description=Google Review GHL (celery worker)
After=network.target redis-server.service postgresql.service

[Service]
User=ubuntu
Group=www-data
WorkingDirectory=/var/www/google-review-ghl
ExecStart=/var/www/google-review-ghl/.venv/bin/celery -A base worker -E \
    --loglevel=info --concurrency=2 \
    --soft-time-limit=18000 --time-limit=18300 --max-tasks-per-child=25
Restart=always
KillSignal=SIGTERM
TimeoutStopSec=60

[Install]
WantedBy=multi-user.target
```

No Celery beat is needed (no periodic tasks are defined).

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now google-review-ghl google-review-ghl-celery
sudo systemctl status google-review-ghl google-review-ghl-celery
```

## 11. Nginx

`/etc/nginx/sites-available/google-review-ghl`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name google-review-glh.entanglecommerce.com;

    client_max_body_size 20M;

    location /static/ {
        alias /var/www/google-review-ghl/assets/;
        gzip_static on;               # Vite already emits .gz files
        expires 7d;
        access_log off;
    }

    location /widget/ {
        alias /var/www/google-review-ghl/web-widget-app/dist/;
        try_files $uri $uri/ /widget/index.html;
    }

    location / {
        proxy_pass http://unix:/run/google-review-ghl/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

Don't add an `X-Frame-Options` header in Nginx: the app is embedded in HighLevel iframes (`X_FRAME_OPTIONS = "ALLOWALL"` in Django).

```bash
sudo ln -s /etc/nginx/sites-available/google-review-ghl /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# nginx (www-data) must be able to read static files
sudo chmod -R g+rX /var/www/google-review-ghl/assets /var/www/google-review-ghl/web-widget-app/dist
```

## 12. HTTPS

```bash
sudo certbot --nginx -d google-review-glh.entanglecommerce.com --redirect -m <your-email> --agree-tos
sudo certbot renew --dry-run
```

Certbot edits the Nginx file to add the 443 block and the HTTP→HTTPS redirect. Renewal is automatic via its systemd timer.

## 13. Point external services at the new domain

| Where | Value |
|---|---|
| GHL Marketplace app → Redirect URL | `https://google-review-glh.entanglecommerce.com/authorize-handler/` |
| GHL Marketplace app → Webhook URL | `https://google-review-glh.entanglecommerce.com/webhook-handler/` |
| GHL custom page URL | `https://google-review-glh.entanglecommerce.com/custompage` |
| GHL custom widget/element builder URL | `https://google-review-glh.entanglecommerce.com/widget/` |
| Stripe webhook endpoint | the Stripe handler route (note: `apps/plans/urls.py` is not included in `base/urls.py`, so check which URL actually reaches `stripe_webhook_handler`) |

## 14. Verify

```bash
curl -I https://google-review-glh.entanglecommerce.com/
curl -I https://google-review-glh.entanglecommerce.com/static/react/manifest.json
sudo journalctl -u google-review-ghl -f
sudo journalctl -u google-review-ghl-celery -f
tail -f /var/www/google-review-ghl/logs/core/core.log
```

Then install the app in a GHL sub-account and open the custom page and the widget builder.

## Redeploying

```bash
cd /var/www/google-review-ghl
git pull
.venv/bin/pip install -r requirements.txt
(cd frontend && yarn install --frozen-lockfile && yarn build)
(cd web-widget-app && npm ci && npm run build)
.venv/bin/python manage.py migrate
.venv/bin/python manage.py collectstatic --noinput
sudo systemctl restart google-review-ghl google-review-ghl-celery
```
