from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.google_review.models import GooglePlace
from apps.google_review.services import ReviewSearchService
from apps.google_review.services.widget_cache import invalidate_widget_cache

from ..serializers import ResponseGooglePlaceSerializer, ReviewSerializer


def get_location_place(query_params: dict, cid):
    """
        query_params must contain location_id 
    """
    location_id = query_params.get("location_id")
    if not location_id:
        return None, Response(
            {"error": "location_id is required"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        place = GooglePlace.objects.get(
            place_id=cid,
            location__location_id=location_id,
        )
    except GooglePlace.DoesNotExist:
        return None, Response(
            {"detail": "Place is not connected to this location"},
            status=status.HTTP_404_NOT_FOUND,
        )
    return place, None


class ReviewListView(APIView):
    def get(self, request, cid):
        place, error = get_location_place(request.query_params, cid)
        if error:
            return error

        reviews = place.reviews.all()

        return Response(
            {
                "place": ResponseGooglePlaceSerializer(place).data,
                "reviews": ReviewSerializer(reviews, many=True).data,
            }
        )

    def patch(self, request, cid):
        place, error = get_location_place(request.query_params, cid)
        if error:
            return error

        review_id = request.data.get("review_id")
        show_review = request.data.get("show_review")

        if review_id is None or not isinstance(show_review, bool):
            return Response(
                {"error": "review_id and boolean show_review are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        review = place.reviews.filter(id=review_id).first()

        if review is None:
            return Response(
                {"detail": "Review not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        review.show_review = show_review
        review.save(update_fields=["show_review"])
        invalidate_widget_cache(place.location.location_id)

        return Response(
            {
                "id": review.id,
                "show_review": review.show_review,
                "message": "Review visibility updated successfully",
            }
        )


class ReviewRefreshView(APIView):
    def post(self, request, cid):
        place, error = get_location_place(request.query_params, cid)
        if error:
            return error

        sort_by = request.data.get(
            "sortBy",
            "newest",
        )

        reviews = ReviewSearchService().get_reviews_for_place(
            place=place,
            sort_by=sort_by,
        )
        invalidate_widget_cache(place.location.location_id)

        return Response(
            {
                "place": ResponseGooglePlaceSerializer(place).data,
                "reviews": ReviewSerializer(
                    reviews,
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )
