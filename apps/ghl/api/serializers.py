from rest_framework import serializers

from apps.ghl.models import GhlLocation
class ContactFormSerializer(serializers.Serializer):
    name = serializers.CharField(required=True)
    email = serializers.EmailField(required=True)
    message = serializers.CharField(required=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    location = serializers.CharField(required=True)
    type = serializers.CharField(required=True)

class GhlLocationMinimalResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = GhlLocation
        fields = ["location_id", "name",]