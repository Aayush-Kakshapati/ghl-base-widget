from rest_framework.exceptions import NotFound
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

class PagePagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 50

    def has_page(self) -> bool:
        return hasattr(self, "page")

    def get_paginated_response(self, data):
        return Response(
            {
                "results": data,
                "page_info": {
                    "next": self.get_next_page_number(),
                    "start_index": self.get_start_index(),
                    "end_index": self.get_end_index(),
                    "total_pages": self.get_total_pages(),
                    "current_page": self.get_current_page(),
                    "total_items": self.get_total_items(),
                    "previous": self.get_previous_page_number(),
                },
            }
        )

    def get_next_page_number(self):
        if self.has_page() and self.page.has_next():
            return self.page.next_page_number()
        return None

    def get_previous_page_number(self):
        if self.has_page() and self.page.has_previous():
            return self.page.previous_page_number()
        return None

    def get_total_pages(self):
        if self.has_page():
            return self.page.paginator.num_pages
        return None

    def get_current_page(self):
        if self.has_page():
            return self.page.number
        return None

    def get_total_items(self):
        if self.has_page():
            return self.page.paginator.count
        return None

    def get_start_index(self):
        if self.has_page():
            return self.page.start_index()
        return None

    def get_end_index(self):
        if self.has_page():
            return self.page.end_index()
        return None

    def paginate_queryset(self, queryset, request, view=None):
        try:
            return super().paginate_queryset(queryset, request, view)
        except NotFound as e:
            # ? Show Empty data even if no data is found
            self.display_page_controls = True
            return []
