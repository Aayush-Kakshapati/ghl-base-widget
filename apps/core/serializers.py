from rest_framework import serializers

class LocationIdRequestSerializer(serializers.Serializer):
    location_id = serializers.CharField()
