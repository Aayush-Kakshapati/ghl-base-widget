import json
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
import logging

from apps.ghl.tasks import (
    process_ghl_install_webhook_task,
    process_ghl_uninstall_webhook_task,
    process_ghl_plan_change_webhook_task,
)
logger = logging.getLogger(__name__)



@csrf_exempt
def webhookHandler(request):
    if request.method != "POST":
        return HttpResponse("Method not allowed", status=405)

    data = json.loads(request.body)
    # logger.info(f"[webhookHandler] Webhook data: {data}")
    type = data.get("type")

    if type is None:
        logger.error("[webhookHandler] No event type found in the webhook data")
        return HttpResponse("Bad Request", status=400)

    match type:
        case "INSTALL":
            process_ghl_install_webhook_task.delay(data)
        case "UNINSTALL":
            process_ghl_uninstall_webhook_task.delay(data)
        case "PLAN_CHANGE":
            process_ghl_plan_change_webhook_task.delay(data)
        case _:
            return HttpResponse(f"Unknown event type {type}", status=400)

    return HttpResponse("Webhook received", status=200)
    