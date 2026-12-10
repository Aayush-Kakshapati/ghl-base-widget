from rest_framework import serializers


class ContactFormSerializer(serializers.Serializer):
    name = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    message = serializers.CharField(required=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    location = serializers.CharField(required=True)