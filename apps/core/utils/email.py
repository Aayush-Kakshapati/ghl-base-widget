import logging
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from rest_framework.response import Response
from rest_framework import status
from apps.ghl.models import GhlLocation
from .aws import get_ses_client


logger = logging.getLogger(__name__)


def _get_email_list(email_string):
    if not email_string:
        return None
    if "," in email_string:
        email_list = [
            email.strip() for email in email_string.split(",") if email.strip()
        ]
    else:
        email_list = [email_string.strip()]
    return email_list


def send_welcome_email(location_id: str):
    """
    Send welcome email to the user when they install the app.

    Args:
        location_id (str): Location ID of the user.
    """
    try:
        location = GhlLocation.objects.get(location_id=location_id)
        if location.welcome_email_sent:
            logger.info(
                f"[send_welcome_email] Welcome email already sent to Location ID: {location_id}"
            )
            return

        user_email = (
            "sujan@qodemedia.net"
            if location.name == "Quantum Scout"
            else location.email
        )
        if not user_email:
            logger.error(
                f"[send_welcome_email] No email recipients found for Location: {location}"
            )
            return

        context = {
            "app_name": settings.APP_NAME,
            "location_name": location.name,
        }
        html_content = render_to_string("email/welcome.html", context)
        text_content = strip_tags(html_content)
        from_email = settings.EMAIL_HOST_USER
        send_email(
            html_content,
            text_content,
            [user_email],
            f"Welcome to {settings.APP_NAME}",
            from_email,
            use_aws=False,
        )
        GhlLocation.objects.filter(location_id=location_id).update(
            welcome_email_sent=True
        )
    except GhlLocation.DoesNotExist:
        logger.error(
            f"[send_welcome_email] Location not found for Location ID: {location_id}"
        )
    except Exception as e:
        logger.error(f"[send_welcome_email] Email sending error: {e}")


def send_email(
    html_content, text_content, email_list, subject, from_email, use_aws, reply_to=None
):
    logger.info(f"[send_email] Sending email to: {email_list} | Subject: {subject}")
    if not email_list or len(email_list) == 0:
        logger.error(f"[send_email] No email recipients.")
        return
    if use_aws:
        ses_client = get_ses_client()
        try:
            ses_client.send_email(
                Destination={"ToAddresses": email_list},
                Message={
                    "Body": {
                        "Html": {"Charset": "UTF-8", "Data": html_content},
                        "Text": {"Charset": "UTF-8", "Data": text_content},
                    },
                    "Subject": {"Charset": "UTF-8", "Data": subject},
                },
                Source=from_email,
                ReplyToAddresses=[reply_to] if reply_to else [from_email],
            )
            logger.info(
                f"[send_email] AWS SES email sent successfully to {email_list} | Subject: {subject}"
            )
        except Exception as e:
            logger.error(f"[send_email] AWS SES sending error: {e}")
    else:
        try:
            email = EmailMultiAlternatives(
                subject=subject, body=text_content, from_email=from_email, to=email_list
            )
            email.attach_alternative(html_content, "text/html")
            email.send()
            logger.info(
                f"send_email] Default SMTP email sent successfully to {email_list} | Subject: {subject}"
            )
        except Exception as e:
            logger.error(f"[send_email] Default SMTP sending error: {e}")
