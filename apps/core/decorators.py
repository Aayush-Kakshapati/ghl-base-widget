import time
import json
from functools import wraps
from django.db.transaction import atomic
from apps.core.exceptions import CustomException
from rest_framework.response import Response
from django.http.response import Http404
from rest_framework import status
from django.db.utils import IntegrityError
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError as RestFrameworkValidationError
from django.core.exceptions import (
    MultipleObjectsReturned,
    ObjectDoesNotExist,
    ValidationError,
)
from django.core.paginator import EmptyPage, InvalidPage, PageNotAnInteger
from rest_framework.views import exception_handler as response_generator
from apps.core.exceptions import InvalidCredential
from rest_framework.utils.serializer_helpers import ReturnDict, ReturnList

from .constants import ErrorCodes
from .mixins import ResponseMixin

import logging
logger = logging.getLogger(__name__)


def retry(max_retries=3, delay=10):
    """
    Decorator to retry a function call with a delay.
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, max_retries + 1):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    if attempt < max_retries:
                        print(f"[retry] Attempt {attempt} failed: {e}. Retrying in {delay} seconds...")
                        time.sleep(delay)
                    else:
                        print(f"[retry] All {max_retries} attempts failed: {e}\n")
        return wrapper
    return decorator

def api_exception_handler(function, use_automic=True, *args, **kwargs):
    @wraps(function)  # type: ignore
    def wrapper(*args, **kwargs):
        try:
            if use_automic:
                with atomic():
                    return function(*args, **kwargs)
            else:
                return function(*args, **kwargs)
        except CustomException as e:
            return ResponseMixin.error_response(
                message=e.message,
                status=e.status_code,
                error=ErrorCodes.INVALID_REQUEST,
                exception=str(e).split('"')[0],
                code=ErrorCodes.INVALID_REQUEST,
            )
        except Exception as exc:
            return custom_exception_handler(exc, function.__class__)

    return wrapper


def custom_exception_handler(exc, context):
    if isinstance(exc, IntegrityError):
        logger.error("Integrity Error", exc_info=exc)
        return ResponseMixin.error_response(
            message="Resource already exists",
            status=status.HTTP_409_CONFLICT,
            error=ErrorCodes.CONFLICT,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.CONFLICT,
        )

    if isinstance(exc, ObjectDoesNotExist):
        logger.error("Object Does Not Exist", exc_info=exc)
        return ResponseMixin.error_response(
            message="Resource not found",
            status=status.HTTP_404_NOT_FOUND,
            error=ErrorCodes.NOT_FOUND,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.NOT_FOUND,
        )

    elif isinstance(exc, PermissionDenied):
        logger.error("Permission Denied", exc_info=exc)
        message = getattr(exc, "detail", "Access denied")
        status_code = (
            exc.status_code
            if hasattr(exc, "status_code")
            else status.HTTP_403_FORBIDDEN
        )
        return ResponseMixin.error_response(
            message=str(message),
            status=status_code,
            error=ErrorCodes.FORBIDDEN,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.FORBIDDEN,
        )

    elif isinstance(exc, MultipleObjectsReturned):
        logger.error("Multiple Object Returned ERROR", exc_info=exc)
        return ResponseMixin.error_response(
            message="Multiple records found",
            status=status.HTTP_400_BAD_REQUEST,
            error=ErrorCodes.INVALID_REQUEST,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.INVALID_REQUEST,
        )

    elif isinstance(exc, RestFrameworkValidationError):
        logger.error("Validation Error", exc_info=exc)
        response = response_generator(exc, "")
        return ResponseMixin._formatted_response(response=response)

    elif isinstance(exc, InvalidCredential):
        logger.error("Invalid Credential", exc_info=exc)
        return ResponseMixin.error_response(
            message=str(exc.detail),
            status=exc.status_code,
            error=ErrorCodes.UNAUTHORIZED,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.UNAUTHORIZED,
        )

    elif isinstance(exc, EmptyPage):
        logger.error("Empty Page", exc_info=exc)
        return ResponseMixin.error_response(
            message="No more items available",
            status=status.HTTP_404_NOT_FOUND,
            error=ErrorCodes.NOT_FOUND,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.NOT_FOUND,
        )

    elif isinstance(exc, PageNotAnInteger):
        logger.error("Page Not An Integer", exc_info=exc)
        return ResponseMixin.error_response(
            message="Invalid page number",
            status=status.HTTP_400_BAD_REQUEST,
            error=ErrorCodes.INVALID_REQUEST,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.INVALID_REQUEST,
        )

    elif isinstance(exc, InvalidPage):
        logger.error("Invalid Page", exc_info=exc)
        return ResponseMixin.error_response(
            message="Invalid page number",
            status=status.HTTP_400_BAD_REQUEST,
            error=ErrorCodes.INVALID_REQUEST,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.INVALID_REQUEST,
        )

    elif isinstance(exc, APIException):
        logger.error("API Error", exc_info=exc)
        status_code = getattr(exc, "status_code", status.HTTP_400_BAD_REQUEST)
        detail = getattr(exc, "detail", "Request could not be processed")

        if isinstance(detail, (dict, ReturnDict)):
            message = (
                detail.get("message")
                or detail.get("detail")
                or "Request could not be processed"
            )
            status_code = getattr(message, "code", status_code)
            code = detail.get("code", None)
            payload = {
                "detail": message,
                "errors": detail,
                "exception": str(exc).split('"')[0],
            }
            if code:
                payload["code"] = code
        elif isinstance(detail, (list, ReturnList)):
            payload = {
                "detail": "Validation failed",
                "errors": detail,
                "exception": str(exc).split('"')[0],
            }
        else:
            payload = {"detail": str(detail), "exception": str(exc).split('"')[0]}

        return ResponseMixin._formatted_response(Response(payload, status=status_code))

    elif isinstance(exc, Http404):
        logger.error("Http404", exc_info=exc)
        return ResponseMixin.error_response(
            message="Resource not found",
            status=status.HTTP_404_NOT_FOUND,
            error=ErrorCodes.NOT_FOUND,
            exception=str(exc).split('"')[0],
            code=ErrorCodes.NOT_FOUND,
        )

    else:
        logger.error("Exception Error", exc_info=exc)
        data = {
            "detail": "An unexpected error occurred. Please try again",
            "exception": str(exc) or "Unknown Error",
        }

        if isinstance(exc, (dict, list)):
            data.update(exc if isinstance(exc, dict) else {"error": exc})
        else:
            exc_str = str(exc)
            if exc_str.startswith("{"):
                try:
                    parsed = json.loads(exc_str)
                    if isinstance(parsed, dict):
                        data.update(parsed)
                except Exception:
                    pass

        return ResponseMixin._formatted_response(
            Response(
                data,
                status=data.get("status", status.HTTP_500_INTERNAL_SERVER_ERROR),
            )
        )


def class_exception_handler_with_function(error_handler):
    def decorator(func):
        def wrapper(self, *args, **kwargs):
            try:
                return func(self, *args, **kwargs)
            except Exception as e:
                error_message = f"An error occurred: {e}"
                error_handler(self, func.__name__, error_message)

        return wrapper

    return decorator