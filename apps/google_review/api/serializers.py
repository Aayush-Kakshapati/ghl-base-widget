from rest_framework import serializers

from apps.google_review.models import GooglePlace, Review, WidgetSetting


class WidgetSettingSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = WidgetSetting
        fields = (
            "id",
            "display_type",
            "items_per_row",
            "animation_type",
            "animation_speed",
            "floating_type",
            "panel_type",
            "floating_position",
            "background_color",
            "text_color",
            "star_color",
            "border_color",
            "card_padding",
            "card_border_radius",
            "card_spacing",
            "font_size",
            "max_reviews",
            "loading_choice",
            "show_reviews_with_text",
            "min_rating",
            "viewport_height",
            "enable_custom_height",
            "fixed_item_height",
            "enable_thumbnail",
            "enable_header",
            "review_text_display",
            "review_text_limit",
            "margin_top",
            "margin_bottom",
            "margin_left",
            "margin_right",
            # Component styling
            "star_size",
            "star_empty_color",
            "star_spacing",
            "font_family",
            "font_weight",
            "reviewer_name_weight",
            "link_color",
            "heading_font_size",
            "heading_font_weight",
            "heading_color",
            "heading_alignment",
            "thumbnail_radius",
            "thumbnail_size",
            "card_border_width",
            "card_shadow",
            "avatar_size",
            "avatar_shape",
            "custom_css"
        )


class GooglePlaceSearchSerializer(serializers.Serializer):
    cid = serializers.CharField()
    title = serializers.CharField()
    address = serializers.CharField(
        required=False,
        allow_blank=True,
    )
    latitude = serializers.FloatField(
        required=False,
    )
    longitude = serializers.FloatField(
        required=False,
    )
    rating = serializers.FloatField(
        required=False,
        allow_null=True,
    )
    ratingCount = serializers.IntegerField(
        required=False,
        allow_null=True,
    )
    category = serializers.CharField(
        required=False,
        allow_blank=True,
    )
    phoneNumber = serializers.CharField(
        required=False,
        allow_null=True,
    )
    position = serializers.IntegerField(
        required=False,
    )
    thumbnailUrl = serializers.CharField(
        required=False,
        allow_null=True 
    )



class ResponseGooglePlaceSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = GooglePlace
        fields = (
            "id",
            "place_id",
            "title",
            "address",
            "latitude",
            "longitude",
            "rating",
            "rating_count",
            "category",
            "phone_number",
            "location",
            "thumbnailUrl"
        )


class ReviewSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Review
        fields = (
            "id",
            "rating",
            "date",
            "review",
            "name",
            "thumbnail",
            "google_place",
            "show_review",
        )
