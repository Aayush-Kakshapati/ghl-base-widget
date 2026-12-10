from django.db import transaction
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.google_review.models import GooglePlace
from apps.google_review.services import (
    GooglePlaceSearchService,
    PlaceConnectionService,
    ReviewSearchService,
)
from apps.google_review.services.place_connect import (
    AlreadyConnectedError,
    LocationNotFoundError,
)

from ..serializers import (
    GooglePlaceSearchSerializer,
    ResponseGooglePlaceSerializer,
    ReviewSerializer,
)


class PlaceSearchView(APIView):
    def get(self, request):
        query = request.query_params.get("q")
        cid = request.query_params.get("cid")
        placeId = request.query_params.get("placeId")
        if not query and not cid and not placeId:
            return Response(
                {"error": "q or cid or placeId parameter is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        places = GooglePlaceSearchService().search(
            query=query, cid=cid, placeId=placeId
        )
        return Response(
            {
                "places": GooglePlaceSearchSerializer(
                    places,
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )


class CurrentPlaceView(APIView):
    """The connected Google place for a given GHL location, if any."""

    def get(self, request):
        location_id = request.query_params.get("location_id")
        if not location_id:
            return Response(
                {"error": "location id parameter is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        place = GooglePlace.objects.filter(
            location__location_id=location_id,
        ).first()

        return Response(
            {
                "place": ResponseGooglePlaceSerializer(place).data if place else None,
            },
            status=status.HTTP_200_OK,
        )


class NoReviewsFoundError(Exception):
    pass


class PlaceConnectView(APIView):
    def post(self, request, cid):
        place_data = request.data
        location_id = place_data.get("location")

        if not location_id:
            return Response(
                {"error": "location is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        rating_count = place_data.get("ratingCount")
        try:
            has_reviews = rating_count is None or int(rating_count) > 0
        except (TypeError, ValueError):
            return Response(
                {"error": "The place's review count is invalid."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not has_reviews:
            return Response(
                {
                    "error": (
                        "This place has no reviews yet. Choose a place with "
                        "at least one review to connect it."
                    ),
                    "code": "place_has_no_reviews",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        connection_service = PlaceConnectionService()
        review_service = ReviewSearchService()

        try:
            connection_service.validate_can_connect(location_id)
            fetched_reviews = review_service.fetch_reviews_for_place(
                place_id=cid,
            )
            if not fetched_reviews:
                raise NoReviewsFoundError

            with transaction.atomic():
                place = connection_service.connect(
                    cid=cid,
                    place_data=place_data,
                    location_id=location_id,
                )
                reviews = review_service.save_reviews_for_place(
                    place,
                    fetched_reviews,
                )
        except LocationNotFoundError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except AlreadyConnectedError as exc:
            return Response(
                {
                    "error": str(exc),
                    "code": "place_already_connected",
                },
                status=status.HTTP_409_CONFLICT,
            )
        except NoReviewsFoundError:
            return Response(
                {
                    "error": (
                        "No reviews were found for this place. Choose a place "
                        "with at least one review to connect it."
                    ),
                    "code": "place_has_no_reviews",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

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


class PlaceDisconnectView(APIView):
    def post(self, request, cid):
        location_id = request.data.get("location")

        if not location_id:
            return Response(
                {"error": "location is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not GooglePlace.objects.filter(
            place_id=cid,
            location__location_id=location_id,
        ).exists():
            return Response(
                {"detail": "Place is not connected"},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            PlaceConnectionService().disconnect(location_id=location_id)
        except LocationNotFoundError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"disconnected": True},
            status=status.HTTP_200_OK,
        )
