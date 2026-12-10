from random import random
from django.db.models.signals import post_save
from django.dispatch import receiver
import logging
from apps.user_plan.models import UserPlan
from apps.plans.models import Plan
from apps.plans.utils.stripe_utils import StripeUtils
from django.utils.text import slugify
import string


logger = logging.getLogger(__name__)

@receiver(post_save, sender=Plan)
def generate_plan_slug(sender, instance: Plan, created: bool, **kwargs):
    try:
        def generate_random_string(length: int) -> str:
            return ''.join(random.choices(string.hexdigits, k=length))
            
        if created and not instance.slug:
            slug = slugify(f"{instance.name}")
            while Plan.objects.filter(slug=slug).exists():
                slug = slugify(f"{instance.name}-{generate_random_string(5)}")
                
            instance.slug = slug
            instance.save(update_fields=['slug'])

    except Exception as e:
        logger.error(f"[generate_plan_slug] Error generating plan slug: {e}")