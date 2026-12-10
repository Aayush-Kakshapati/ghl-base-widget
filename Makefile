run:
	python manage.py runserver

migrations:
	python manage.py makemigrations

migrate:
	python manage.py migrate

superuser:
	python manage.py createsuperuser

# Start BOTH tunnels (Django:8000 + Vite:5173) from ngrok.yml.
# Copy the printed https vite URL into VITE_DEV_SERVER_URL in .env and frontend/.env.
ngrok:
	ngrok start --all --config ngrok.aayush.yml

# Run the Vite dev server exposed for the tunnel.
dev:
	cd frontend && yarn dev

install:
	.venv/bin/python -m pip install -r requirements.txt

collect:
	python manage.py collectstatic --noinput

seed_plans:
	python manage.py seed_plans

build:
	cd frontend && yarn build && cd ..

worker:
	python -m watchfiles "celery -A base worker -E --pool=solo --loglevel=info --autoscale=10,1 --soft-time-limit=18000 --time-limit=18300 --max-tasks-per-child=25" .env apps
