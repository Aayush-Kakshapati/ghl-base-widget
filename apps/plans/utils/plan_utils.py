import logging
from apps.core.exceptions import CustomException
from apps.plans.models import Plan

logger = logging.getLogger(__name__)

class PlanUtils:
    def get_plan_by_external_id(external_plan_id: str) -> Plan:
        """
        Get the plan by external plan id.
        """
        try:
            if not external_plan_id:
                raise CustomException(400, "Plan ID is required")
            plan = Plan.objects.filter(external_plan_id=external_plan_id).first()
            if not plan:
                raise CustomException(404, f"Plan not found for : {external_plan_id}")
            return plan
        except Exception as e:
            logger.error(f"[get_plan_by_external_id] Exception for {external_plan_id}: {e}")
            raise CustomException(500, "Internal server error")

    def get_free_plan() -> Plan | None:
        """
        Get GHL free plan by slug "free"
        Returns the plan if found, otherwise returns None
        """
        plan = Plan.objects.filter(provider=Plan.Provider.GHL, slug__iexact="free").first()
        return plan
