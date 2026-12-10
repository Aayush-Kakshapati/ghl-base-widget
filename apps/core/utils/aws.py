from django.conf import settings
import boto3
from botocore.exceptions import ClientError
import logging

# Configure logging
logger = logging.getLogger(__name__)


# Boto3 client initialization
def get_ses_client():
    """
    Initialize and return a Boto3 SES client.
    """
    if not hasattr(get_ses_client, "client"):
        get_ses_client.client = boto3.client(
            "ses",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
        )
    return get_ses_client.client
