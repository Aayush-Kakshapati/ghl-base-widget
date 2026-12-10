import json
from django.http import JsonResponse
from django.shortcuts import render
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from apps.plans.models import Plan
from apps.ghl.models import GhlLocation
from apps.user_plan.models import UserPlan
from django.http import HttpResponse

def payment_callback(request, type=None, sts=None, session_id=None):
    """
    Payment callback view to handle the payment callback from the Stripe checkout page.

    :param request: The HTTP request object.
    :param type: The type of payment (currently only stripe is supported).
    :param sts: The status of the payment (s for success, c for cancelled, f for failed).
    :param session_id: The session ID of the payment.

    :return: The HTTP response object.
    """
    if type != "stripe":
        return HttpResponse("Invalid type", status=400)

    if not sts or sts not in ["s", "c"]:
        return HttpResponse("Invalid sts", status=400)

    if sts == "s":
        if not session_id:
            return HttpResponse("Invalid session", status=400)
        return HttpResponse("Payment successful! You can close this page now and refresh the page to see the updated plan.", status=200)
    if sts == "c":
        return HttpResponse("Payment cancelled! You can close this page now.", status=200)

    return HttpResponse("Payment Failed", status=400)

@csrf_exempt
def get_plans(request):
    if request.method != "POST":
        return JsonResponse({"message": "Method not allowed"}, status=405)
    
    data = json.loads(request.body)
    location_id = data.get("location_id")
    provider = data.get("provider", Plan.Provider.GHL)

    location = None
    if location_id:
        try:
            location = GhlLocation.objects.get(location_id=location_id)
        except GhlLocation.DoesNotExist:
            return JsonResponse({"message": "Invalid location."}, status=400)
    
    active_plan = None
    if location:
        active_plan = UserPlan.objects.filter(location=location).first()
        if not active_plan:
            return JsonResponse({"message": "No active plan found."}, status=400)
    
    plans = Plan.objects.filter(active=True, provider=provider).order_by("price")
    plans_data = []
    for plan in plans:
        plan_slug = slugify(plan.name)
        is_free_plan = plan_slug == "free"
        plans_data.append({
            "id": plan.external_plan_id,
            "name": plan.name,
            "slug": plan_slug,
            "price": plan.price,
            "is_popular": plan_slug == "basic",
            "is_current_plan": active_plan.plan.id == plan.id if active_plan else False,
            "provider": plan.provider,
            "services": [
                {
                    "title": f"Transcribe limit: {plan.duration//60} minutes {'' if is_free_plan else 'per month'}",
                    "status": True,
                },
                {
                    "title": "Transcribe and summarize all incoming calls",
                    "status": True,
                },
                {
                    "title": "Uses latest AI models",
                    "status": True,
                },
                {
                    "title": "Call History Access",
                    "status": True,
                },
                {
                    "title": "Use Call Summary and Transcription in Webhook",
                    "status": plan_slug not in ["free"],
                }
            ],
        })
    return JsonResponse({"plans": plans_data}, status=200)