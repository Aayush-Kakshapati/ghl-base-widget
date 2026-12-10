#!/usr/bin/env bash

set -e

case "${1:-}" in
  run)
    python manage.py runserver
    ;;
  migrations)
    python manage.py makemigrations
    ;;
  migrate)
    python manage.py migrate
    ;;
  superuser)
    python manage.py createsuperuser
    ;;
  ngrok)
    # Start BOTH tunnels (Django:8000 + Vite:5173) from ngrok.aayush.yml.
    # Copy the printed https vite URL into VITE_DEV_SERVER_URL in .env and frontend/.env.
    ngrok start --all --config ngrok.aayush.yml
    ;;
  dev)
    (cd frontend && yarn dev)
    ;;
  freeze)
    pipreqs . --force
    ;;
  install)
    .venv/bin/python -m pip install -r requirements.txt
    ;;
  collect)
    python manage.py collectstatic --noinput
    ;;
  seed_plans)
    python manage.py seed_plans
    ;;
  build)
    (cd frontend && yarn build)
    ;;
  worker)
    python -m watchfiles "celery -A base worker -E --pool=solo --loglevel=info --autoscale=10,1 --soft-time-limit=18000 --time-limit=18300 --max-tasks-per-child=25" .env apps
    ;;
  *)
    echo "Usage: $0 {run|migrations|migrate|superuser|ngrok|dev|freeze|install|collect|seed_plans|build|worker}"
    exit 1
    ;;
esac
