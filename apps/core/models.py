from django.db import models
from uuid import uuid4


class ExtraFieldsModelsMixin(models.Model):
    id = models.UUIDField(primary_key=True, unique=True, default=uuid4, editable=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True
