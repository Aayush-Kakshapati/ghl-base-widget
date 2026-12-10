from django.conf import settings
from apps.core.decorators import api_exception_handler
from apps.core.views import BaseViewSet
from ..serializers import ContactFormSerializer
from apps.ghl.models import GhlLocation
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from apps.core.utils.email import send_email


class ContactFormViewSet(BaseViewSet):
    serializer_action_classes = {
        'create': ContactFormSerializer,
    }

    def get_queryset(self):
        return []

    @api_exception_handler
    def create(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated_data = serializer.validated_data

        contact_email = validated_data.get("email")
        support_email = settings.SUPPORT_EMAIL

        try:
            location = GhlLocation.objects.get(location_id=validated_data.get("location"))
        except GhlLocation.DoesNotExist:
            return self.return_response({"message": "Location not found."}, status=404)

        context = {
            "app_name": settings.APP_NAME,
            "location_name": location.name,
            **validated_data,
        }
        html_content = render_to_string("email/contact-us.html", context)
        text_content = strip_tags(html_content)
        send_email(
                html_content, 
                text_content, 
                [support_email], 
                f"{settings.APP_NAME} Contact Form Submission", 
                support_email, 
                use_aws=True,
                reply_to=contact_email
            )
        return self.return_response({"message": "Contact form submitted."})