from django.db import models

from apps.core.models import ExtraFieldsModelsMixin


class GhlUser(ExtraFieldsModelsMixin, models.Model):
    user_id = models.CharField(max_length=50, unique=True, db_index=True)
    company_id = models.CharField(max_length=50, db_index=True)
    user_type = models.CharField(max_length=25)
    expires_in = models.IntegerField()
    expires_in_dt = models.DateTimeField(null=True, blank=True)
    token_type = models.CharField(max_length=25)
    scope = models.CharField(max_length=255)
    plan_id = models.CharField(max_length=50, null=True, blank=True)
    location_id = models.CharField(max_length=50, null=True, blank=True, db_index=True)
    approved_locations = models.JSONField(default=list, blank=True)
    access_token = models.TextField()
    refresh_token = models.TextField()
    token_refreshed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"UserId: {self.user_id} - Type: {self.user_type}"
    
    class Meta:
        ordering = ('-created_at',)

    @classmethod
    def create_or_update_user(self, user_id, **kwargs):
        """
        Create or update a GhlUser instance.

        :param user_id: The unique identifier for the user.
        :param kwargs: Additional fields to be updated or set on the model instance.
        :return: A tuple of (object, created), where object is the updated or created GhlUser instance, and created is a boolean specifying whether a new instance was created.
        """
        user, _ = self.objects.update_or_create(
            user_id=user_id,
            defaults=kwargs,
        )
        return user


class GhlLocation(ExtraFieldsModelsMixin, models.Model):
    location_id = models.CharField(max_length=50, unique=True, db_index=True)
    ghl_user = models.ForeignKey(GhlUser, on_delete=models.CASCADE)
    name = models.CharField(max_length=100, null=True, blank=True)
    country = models.CharField(max_length=50, null=True, blank=True)
    email = models.EmailField(null=True, blank=True)
    phone = models.CharField(max_length=25, null=True, blank=True)
    welcome_email_sent = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.name}"
    
    class Meta:
        ordering = ('-created_at',)
