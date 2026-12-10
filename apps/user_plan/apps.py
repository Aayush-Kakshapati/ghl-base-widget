from django.apps import AppConfig


class UserPlanConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.user_plan'

    def ready(self):
        import apps.user_plan.signals
