from rest_framework.exceptions import APIException
from rest_framework import status
from django.utils.translation import gettext_lazy as _

class CustomException(Exception):
    def __init__(self, status_code: int, message="An error occurred"):
        self.status_code = status_code
        self.message = message
        super().__init__(self.message)

class InvalidCredential(APIException):
    status_code = status.HTTP_203_NON_AUTHORITATIVE_INFORMATION
    default_detail = _("invalid password or username")
    default_code = "Invalid credentials"