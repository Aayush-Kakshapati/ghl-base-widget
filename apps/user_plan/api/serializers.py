from rest_framework import serializers

class UserPlanRequestSerializer(serializers.Serializer):
    location_id = serializers.CharField()