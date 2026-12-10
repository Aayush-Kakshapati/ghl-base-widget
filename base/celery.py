import os

from celery import Celery
from django.conf import settings


os.environ.setdefault("DJANGO_SETTINGS_MODULE", "base.settings")

app = Celery()

# Load config from Django settings with CELERY_ prefix
app.config_from_object("django.conf:settings", namespace="CELERY")

# Auto-discover tasks modules for each INSTALLED_APPS entry (related_name must be a str, not a tuple).
app.autodiscover_tasks(lambda: settings.INSTALLED_APPS, related_name="tasks")


@app.task(bind=True)
def debug_task(self):  # pragma: no cover
    print(f"Request: {self.request!r}")
