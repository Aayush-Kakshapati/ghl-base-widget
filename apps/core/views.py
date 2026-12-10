from django.shortcuts import render
from apps.core.mixins import ResponseMixin
from apps.core.decorators import api_exception_handler
from apps.core.pagination import PagePagination
from rest_framework.viewsets import GenericViewSet
from rest_framework.mixins import ListModelMixin

class MultiSerializerViewSetMixin(object):
    """
    Mixin that enables viewsets to use different serializer classes for different actions.

    Provides the ability to define action-specific serializers via the
    `serializer_action_classes` attribute, allowing fine-grained control
    over serialization for different CRUD operations.
    """

    serializer_action_classes = {}

    def get_serializer_class(self):
        try:
            return self.serializer_action_classes.get(
                self.action, getattr(self, "serializer_class", None)
            )
        except Exception as e:
            return getattr(self, "serializer_class", None)
class BaseViewSet(
    ResponseMixin,
    MultiSerializerViewSetMixin,
    GenericViewSet,
    # ListModelMixin,
):
    """
    Base viewset for public API endpoints.

    Combines list functionality, multi-serializer support, and response formatting.
    Uses slug-based lookups and includes pagination. Provides enhanced serializer
    handling with Swagger compatibility and decorated list action with exception handling.
    """

    pagination_class = PagePagination

    @api_exception_handler
    def dispatch(self, request, *args, **kwargs):
        return super().dispatch(request, *args, **kwargs)

    def get_serializer(self, *args, **kwargs):
        """
        Return the serializer instance that should be used for validating and
        deserializing input, and for serializing output.
        """

        serializer_class = self.get_serializer_class()
        if serializer_class is None and getattr(self, "swagger_fake_view", False):
            return None
        kwargs.setdefault("context", self.get_serializer_context())
        return serializer_class(*args, **kwargs)

    # @api_exception_handler
    # def list(self, request, *args, **kwargs):
    #     return self.formatted_response(super().list(request, *args, **kwargs))