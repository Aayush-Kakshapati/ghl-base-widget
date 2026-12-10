from rest_framework import serializers
from apps.plans.models import Plan

class PlanListRequestSerializer(serializers.Serializer):
    location_id = serializers.CharField()
    provider = serializers.ChoiceField(choices=Plan.Provider.choices, default=Plan.Provider.GHL)

class PlanUpgradeRequestSerializer(serializers.Serializer):
    location_id = serializers.CharField()
    plan_id = serializers.CharField()
    provider = serializers.ChoiceField(choices=Plan.Provider.choices, default=Plan.Provider.GHL)