import os 
from django.conf import settings

def export_vars(request):
    data = {}
    # data['DEBUG'] = os.environ['DJANGO_SETTINGS_MODULE']
    data['DEBUG'] = settings.DEBUG
    data['APP_NAME'] = settings.APP_NAME
    data['GHL_APP_ID'] = settings.GHL_APP_ID
    return data