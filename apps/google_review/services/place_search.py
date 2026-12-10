from .serper_service import SerperService


class GooglePlaceSearchService(SerperService):
    def __init__(self):
        super().__init__()

    def search(self, query=None, cid=None, placeId=None):
        data = self.search_places(query, cid, placeId)
        return data.get("places", [])
