from django.db import transaction

from apps.google_review.models import GooglePlace, Review

from .serper_service import SerperService


class ReviewSearchService(SerperService):
    MAX_REVIEWS = 100

    def __init__(self):
        super().__init__()

    def fetch_reviews_for_place(self, place_id, sort_by="newest"):
        reviews = []
        seen_review_ids = set()
        seen_page_tokens = set()

        data = self.get_reviews(
            cid=place_id,
            sort_by=sort_by,
        )

        while True:
            if not isinstance(data, dict):
                raise ValueError("Review provider returned an invalid response")

            page_reviews = data.get("reviews")
            if not isinstance(page_reviews, list):
                raise ValueError("Review provider response must contain a reviews list")

            for review_data in page_reviews:
                if not isinstance(review_data, dict):
                    raise ValueError("Review provider returned an invalid review")

                review_id = review_data.get("id")
                if review_id is None or not str(review_id):
                    raise ValueError("Review provider returned a review without an ID")

                review_id = str(review_id)
                if review_id in seen_review_ids:
                    continue

                seen_review_ids.add(review_id)
                reviews.append(review_data)
                if len(reviews) >= self.MAX_REVIEWS:
                    break

            if len(reviews) >= self.MAX_REVIEWS:
                break

            next_page_token = data.get("nextPageToken")
            if not next_page_token:
                break

            token_key = str(next_page_token)
            if token_key in seen_page_tokens:
                raise ValueError("Review provider repeated a pagination token")
            seen_page_tokens.add(token_key)

            data = self.get_reviews(
                cid=place_id,
                sort_by=sort_by,
                next_page_token=next_page_token,
            )

        return reviews

    @transaction.atomic
    def save_reviews_for_place(self, place, review_data):
        place = GooglePlace.objects.select_for_update().get(pk=place.pk)

        saved_reviews = []
        review_ids = set()
        for item in review_data[: self.MAX_REVIEWS]:
            if not isinstance(item, dict):
                raise ValueError("Review provider returned an invalid review")

            review_id = item.get("id")
            if review_id is None or not str(review_id):
                raise ValueError("Review provider returned a review without an ID")
            review_id = str(review_id)
            if review_id in review_ids:
                continue

            user_data = item.get("user") or {}
            if not isinstance(user_data, dict):
                raise ValueError("Review provider returned invalid reviewer data")

            review, _ = Review.objects.update_or_create(
                review_id=review_id,
                google_place=place,
                defaults={
                    "google_place": place,
                    "rating": item["rating"],
                    "date": item["date"],
                    "iso_date": item.get("isoDate"),
                    "review": item.get("snippet") or item.get("review", ""),
                    "name": user_data.get("name", ""),
                    "thumbnail": user_data.get("thumbnail"),
                },
            )

            review_ids.add(review_id)
            saved_reviews.append(review)

        stale_reviews = Review.objects.filter(google_place=place)
        if review_ids:
            stale_reviews.exclude(review_id__in=review_ids).delete()
        else:
            stale_reviews.delete()

        return saved_reviews

    def get_reviews_for_place(self, place_id=None, place=None, sort_by="newest"):
        if place is None:
            if place_id is None:
                raise ValueError("Either place_id or place must be provided")
            matching_places = GooglePlace.objects.filter(place_id=place_id)
            if matching_places.count() > 1:
                raise ValueError(
                    "A connected place is required when a Google place is shared "
                    "by multiple locations"
                )
            place = matching_places.get()

        fetched_reviews = self.fetch_reviews_for_place(
            place_id=place.place_id,
            sort_by=sort_by,
        )
        # An empty result is more likely a provider hiccup than every review
        # being removed, so keep what is already stored.
        if not fetched_reviews:
            return list(place.reviews.all())
        return self.save_reviews_for_place(place, fetched_reviews)
