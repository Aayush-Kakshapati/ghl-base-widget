from django.apps import AppConfig

class GoogleReviewConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.google_review'

    def ready(self):
        from . import signals
