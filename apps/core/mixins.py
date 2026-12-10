from http import HTTPStatus
from typing import Any, Dict

from rest_framework import status
from rest_framework.response import Response

from apps.core.constants import ErrorCodes


class ResponseMixin:
    @staticmethod
    def get_error_code(status_code: int) -> str:
        mapping = {
            200: ErrorCodes.SUCCESS,
            201: ErrorCodes.SUCCESS,
            202: ErrorCodes.SUCCESS,
            204: ErrorCodes.SUCCESS,
            400: ErrorCodes.INVALID_REQUEST,
            401: ErrorCodes.UNAUTHORIZED,
            403: ErrorCodes.FORBIDDEN,
            404: ErrorCodes.NOT_FOUND,
            405: ErrorCodes.METHOD_NOT_ALLOWED,
            406: ErrorCodes.NOT_ACCEPTABLE,
            408: ErrorCodes.REQUEST_TIMEOUT,
            409: ErrorCodes.CONFLICT,
            410: ErrorCodes.GONE,
            411: ErrorCodes.LENGTH_REQUIRED,
            412: ErrorCodes.PRECONDITION_FAILED,
            413: ErrorCodes.PAYLOAD_TOO_LARGE,
            414: ErrorCodes.URI_TOO_LONG,
            415: ErrorCodes.UNSUPPORTED_MEDIA_TYPE,
            416: ErrorCodes.RANGE_NOT_SATISFIABLE,
            417: ErrorCodes.EXPECTATION_FAILED,
            418: ErrorCodes.IM_A_TEAPOT,
            421: ErrorCodes.MISDIRECTED_REQUEST,
            422: ErrorCodes.UNPROCESSABLE_ENTITY,
            423: ErrorCodes.LOCKED,
            424: ErrorCodes.FAILED_DEPENDENCY,
            425: ErrorCodes.TOO_EARLY,
            426: ErrorCodes.UPGRADE_REQUIRED,
            428: ErrorCodes.PRECONDITION_REQUIRED,
            429: ErrorCodes.TOO_MANY_REQUESTS,
            431: ErrorCodes.REQUEST_HEADER_FIELDS_TOO_LARGE,
            451: ErrorCodes.UNAVAILABLE_FOR_LEGAL_REASONS,
            500: ErrorCodes.INTERNAL_SERVER_ERROR,
            501: ErrorCodes.NOT_IMPLEMENTED,
            502: ErrorCodes.BAD_GATEWAY,
            503: ErrorCodes.SERVICE_UNAVAILABLE,
            504: ErrorCodes.GATEWAY_TIMEOUT,
            505: ErrorCodes.HTTP_VERSION_NOT_SUPPORTED,
            507: ErrorCodes.INSUFFICIENT_STORAGE,
            508: ErrorCodes.LOOP_DETECTED,
            510: ErrorCodes.NOT_EXTENDED,
            511: ErrorCodes.NETWORK_AUTHENTICATION_REQUIRED,
        }
        return mapping.get(status_code, ErrorCodes.SUCCESS)

    @staticmethod
    def _formatted_response(
        response: Response,
        extra_data: Dict[str, Any] | None = None,
        ignore_none: bool = False,
    ) -> Response:
        status_code = response.status_code
        data = getattr(response, "data", None)

        is_success = 200 <= status_code < 300
        code = ResponseMixin.get_error_code(status_code)

        extra: Dict[str, Any] = {}
        if extra_data:
            extra = {
                key: value
                for key, value in extra_data.items()
                if value is not None or not ignore_none
            }

        message_override = extra.pop("message", None)
        code_override = extra.pop("code", None)

        if code_override:
            code = code_override

        message = None
        if isinstance(data, dict):
            message = data.get("message") or data.get("detail")

        if not message:
            message = message_override

        if not message:
            try:
                message = HTTPStatus(status_code).phrase
            except Exception:
                message = "OK" if is_success else "Request failed"

        message = str(message)

        formatted: Dict[str, Any] = {
            "success": is_success,
            "status": status_code,
            "code": code,
            "message": message,
        }

        if is_success:
            payload: Any
            if isinstance(data, dict):
                if "code" in data and not code_override:
                    code = data.get("code") or code
                    formatted["code"] = code
                if "message" in data and message_override is None:
                    formatted["message"] = str(data.get("message"))
                payload = data.get("data", data)
            else:
                payload = data

            if payload is None:
                payload = {}

            if isinstance(payload, dict):
                payload = {
                    key: value
                    for key, value in payload.items()
                    if key not in {"success", "code", "message", "error"}
                    and (value is not None or not ignore_none)
                }

            if extra:
                if isinstance(payload, dict):
                    payload.update(extra)
                else:
                    payload = {"results": payload, **extra}

            formatted["data"] = payload
        else:
            error_payload: Any = message
            exception_payload: Any = None

            if isinstance(data, dict):
                if "code" in data and not code_override:
                    code = data.get("code") or code
                    formatted["code"] = code
                exception_payload = data.get("exception")
                error_payload = (
                    data.get("error")
                    or data.get("detail")
                    or data.get("message")
                    or data
                )
            elif isinstance(data, (list, tuple)):
                error_payload = list(data)
            elif data is not None:
                error_payload = data

            formatted["error"] = error_payload
            if exception_payload is not None:
                formatted["exception"] = exception_payload

        formatted["code"] = code
        return Response(formatted, status=status_code)

    @staticmethod
    def _return_response(
        response_data: dict,
        status: int = 200,
        extra_data: dict = None,
        ignore_none: bool = False,
    ):
        response = Response(response_data, status=status)
        return ResponseMixin._formatted_response(
            response, extra_data=extra_data, ignore_none=ignore_none
        )

    # Success helpers
    @staticmethod
    def success_response(
        data: Any = None,
        *,
        message: str | None = None,
        status: int = status.HTTP_200_OK,
        code: str | None = None,
        extra: Dict[str, Any] | None = None,
        ignore_none: bool = False,
    ) -> Response:
        payload: Dict[str, Any] = {}
        if isinstance(data, dict):
            payload.update(data)
        elif data is not None:
            payload["result"] = data

        extra_data: Dict[str, Any] = extra.copy() if extra else {}
        if message:
            extra_data["message"] = message
        if code:
            extra_data["code"] = code

        return ResponseMixin._return_response(
            payload, status=status, extra_data=extra_data, ignore_none=ignore_none
        )

    @staticmethod
    def created_response(
        data: Any = None,
        *,
        message: str | None = None,
        extra: Dict[str, Any] | None = None,
        ignore_none: bool = False,
    ) -> Response:
        return ResponseMixin.success_response(
            data,
            message=message,
            status=status.HTTP_201_CREATED,
            extra=extra,
            ignore_none=ignore_none,
        )

    @staticmethod
    def no_content_response(
        *, message: str | None = None, extra: Dict[str, Any] | None = None
    ) -> Response:
        extra_data = extra.copy() if extra else {}
        if message:
            extra_data["message"] = message
        return ResponseMixin._return_response(
            {},
            status=status.HTTP_204_NO_CONTENT,
            extra_data=extra_data,
            ignore_none=True,
        )

    @staticmethod
    def error_response(
        message: str,
        *,
        status: int = status.HTTP_400_BAD_REQUEST,
        error: Any | None = None,
        code: str | None = None,
        exception: Any | None = None,
    ) -> Response:
        payload: Dict[str, Any] = {}
        payload["error"] = error if error is not None else message
        if exception is not None:
            payload["exception"] = exception

        extra_data: Dict[str, Any] = {"message": message}
        if code:
            extra_data["code"] = code

        return ResponseMixin._return_response(
            payload,
            status=status,
            extra_data=extra_data,
            ignore_none=True,
        )

    def formatted_response(self, response: Response, extra_data: dict = None):
        return ResponseMixin._formatted_response(response, extra_data=extra_data)

    def return_response(
        self,
        response_data: dict,
        status: int = 200,
        extra_data: dict = None,
        ignore_none: bool = False,
    ):

        return self._return_response(
            response_data, status=status, extra_data=extra_data, ignore_none=ignore_none
        )

