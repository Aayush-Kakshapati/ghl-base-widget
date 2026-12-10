from django.urls import path

from .views import (
    CurrentPlaceView,
    PlaceConnectView,
    PlaceDisconnectView,
    PlaceSearchView,
    ReviewListView,
    ReviewRefreshView,
    InstallationView,
    WidgetSettingView,
)

urlpatterns = [
    path(
        "places/search/",
        PlaceSearchView.as_view(),
        name="place-search",
    ),

    path(
        "places/current/",
        CurrentPlaceView.as_view(),
        name="place-current",
    ),

    path(
        "places/<str:cid>/connect/",
        PlaceConnectView.as_view(),
        name="place-connect",
    ),

    path(
        "places/<str:cid>/disconnect/",
        PlaceDisconnectView.as_view(),
        name="place-disconnect",
    ),

    path(
        "places/<str:cid>/reviews/",
        ReviewListView.as_view(),
        name="place-reviews",
    ),

    path(
        "places/<str:cid>/reviews/refresh/",
        ReviewRefreshView.as_view(),
        name="place-reviews-refresh",
    ),

    path(
        "widget-settings/",
        WidgetSettingView.as_view(),
        name="widget-settings",
    ),
    path(
        "web-widget/data/",
        InstallationView.as_view(),
        name="installation",
    ),
]