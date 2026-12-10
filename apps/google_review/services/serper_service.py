import requests
from django.conf import settings


class SerperService:
    def __init__(self):
        self.headers = {
            "X-API-KEY": settings.SERPER_API_KEY,
            "Content-Type": "application/json",
        }

    def _post(self, url, payload):
        response = requests.post(
            url,
            headers=self.headers,
            json=payload,
            timeout=15,
        )
        response.raise_for_status()
        return response.json()

    def search_places(self, query, cid=None, placeId=None):
        payload = {
            "q": query or cid or placeId,
        }
        if cid:
            payload["cid"] = cid
        if placeId:
            payload["placeId"] = placeId

        return self._post(
            settings.SERPER_PLACES_URL,
            payload,
        )

    def get_reviews(self, cid, sort_by="newest", next_page_token=None):
        payload = {
            "cid": cid,
            "sortBy": sort_by,
        }
        if next_page_token:
            payload["nextPageToken"] = next_page_token

        return self._post(
            settings.SERPER_REVIEW_URL,
            payload,
        )
 