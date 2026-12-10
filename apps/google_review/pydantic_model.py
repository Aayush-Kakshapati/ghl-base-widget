from pydantic import BaseModel

class SearchParameters(BaseModel):
    q: str | None = None
    type: str
    num: int
    page: int
    engine: str
    cid: str | None = None

class SearchResult(BaseModel):
    search_parameters: int
    place: int
    position: int
    