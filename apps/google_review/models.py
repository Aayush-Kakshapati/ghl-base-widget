from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

from apps.core.models import ExtraFieldsModelsMixin
from apps.ghl.models import GhlLocation

from .validators import validate_css_color, validate_css_content

# Create your models here.


class WidgetSetting(ExtraFieldsModelsMixin, models.Model):
    class DisplayType(models.TextChoices):
        LIST = "list", "List"
        GRID = "grid", "Grid"
        CAROUSEL = "carousel", "Carousel"
        FLOATING = "floating", "Floating"
        SUMMARY = "summary", "Summary"
        RATING = "rating", "Rating"

    class FloatingType(models.TextChoices):
        DEFAULT = "default", "Default"
        CARD = "card", "Card"
        RATING_BADGE = "rating_badge", "Rating_Badge"

    class PanelType(models.TextChoices):
        POPUP = "pop_up", "PopUp"
        SLIDEIN = "slide_in", "SlideIn"

    class AnimationType(models.TextChoices):
        SLIDE = "slide", "Slide"
        SCROLL = "scroll", "Scroll/Continuous"

    class AnimationSpeed(models.TextChoices):
        SLOW = "slow", "Slow"
        NORMAL = "normal", "Normal"
        FAST = "fast", "Fast"

    class Position(models.TextChoices):
        BOTTOM_LEFT = "bottom-left", "Bottom Left"
        BOTTOM_RIGHT = "bottom-right", "Bottom Right"
        TOP_LEFT = "top-left", "Top Left"
        TOP_RIGHT = "top-right", "Top Right"
        RIGHT = "right", "Right"
        LEFT = "left", ""

    class LoadMore(models.TextChoices):
        SCROLL = "scroll", "Scroll"
        VIEW_MORE = "view-more", "View More"

    class FontFamily(models.TextChoices):
        INHERIT = "inherit", "Site default"
        SERIF = "serif", "Serif"
        MONO = "mono", "Monospace"
        ROUNDED = "rounded", "Rounded"

    class FontWeight(models.IntegerChoices):
        THIN = 200, "Thin"
        NORMAL = 400, "Normal"
        SEMIBOLD = 600, "Semibold"
        BOLD = 800, "Bold"

    class Alignment(models.TextChoices):
        LEFT = "left", "Left"
        CENTER = "center", "Center"
        RIGHT = "right", "Right"

    class Shadow(models.TextChoices):
        NONE = "none", "None"
        SM = "sm", "Small"
        MD = "md", "Medium"
        LG = "lg", "Large"

    class AvatarShape(models.TextChoices):
        CIRCLE = "circle", "Circle"
        ROUNDED = "rounded", "Rounded"
        SQUARE = "square", "Square"

    location = models.ForeignKey(
        GhlLocation,
        on_delete=models.CASCADE,
        related_name="widget_setting",
        verbose_name=_("Location"),
    )
    display_type = models.CharField(
        max_length=20,
        choices=DisplayType.choices,
        default=DisplayType.CAROUSEL,
    )
    items_per_row = models.PositiveSmallIntegerField(
        default=3,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(4),
        ],
    )
    animation_type = models.CharField(
        max_length=20,
        choices=AnimationType.choices,
        default=AnimationType.SLIDE,
    )
    animation_speed = models.CharField(
        max_length=20,
        choices=AnimationSpeed.choices,
        default=AnimationSpeed.NORMAL,
    )
    floating_type = models.CharField(
        max_length=20,
        choices=FloatingType.choices,
        default=FloatingType.DEFAULT
    )
    panel_type = models.CharField(
        max_length=20,
        choices=PanelType.choices,
        default=PanelType.POPUP,
    )
    floating_position = models.CharField(
        max_length=20,
        choices=Position.choices,
        default=Position.BOTTOM_RIGHT,
    )
    loading_choice = models.CharField(
        max_length=20, choices=LoadMore.choices, default=LoadMore.SCROLL
    )

    show_reviews_with_text = models.BooleanField(
        default=True,
        verbose_name=_("Show reviews with text"),
    )

    min_rating = models.PositiveSmallIntegerField(
        default=4,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name=_("Minimum rating"),
    )

    background_color = models.CharField(max_length=20, default="#F6F6F8")
    font_size = models.PositiveSmallIntegerField(
        default=14,
        validators=[MinValueValidator(10), MaxValueValidator(24)],
    )
    max_reviews = models.PositiveSmallIntegerField(
        default=12,
        validators=[MinValueValidator(5), MaxValueValidator(100)],
    )
    viewport_height = models.IntegerField(
        null=True,
        blank=True,
    )

    enable_custom_height = models.BooleanField(default=False)
    fixed_item_height = models.BooleanField(default=False)
    enable_thumbnail = models.BooleanField(default=True)
    enable_header = models.BooleanField(default=True)

    review_text_display = models.CharField(
        max_length=20,
        choices=(
            ("scroll", "Scroll"),
            ("read-more", "Read More"),
            ("truncate", "Truncate"),
        ),
        default="read-more",
    )
    review_text_limit = models.PositiveIntegerField(default=75)
    margin_top = models.PositiveIntegerField(default=35)
    margin_bottom = models.PositiveIntegerField(default=35)
    margin_right = models.PositiveIntegerField(default=20)
    margin_left = models.PositiveIntegerField(default=20)

    # ------------------------------------------------------------------
    # Component styling
    # Colour fields marked "blank = inherit" fall back to a base colour
    # (text_color / background_color) when empty.
    # ------------------------------------------------------------------

    # Stars
    star_size = models.PositiveSmallIntegerField(
        default=14,
        validators=[MinValueValidator(8), MaxValueValidator(32)],
        verbose_name=_("Star size (px)"),
    )
    star_color = models.CharField(max_length=20, default="#FFBB29")
    star_empty_color = models.CharField(
        max_length=20,
        default="#D1D5DB",
        validators=[validate_css_color],
        verbose_name=_("Empty star colour"),
    )
    star_spacing = models.PositiveSmallIntegerField(
        default=2,
        validators=[MinValueValidator(0), MaxValueValidator(8)],
        verbose_name=_("Gap between stars (px)"),
    )

    # Typography
    text_color = models.CharField(max_length=20, default="#303030")
    font_family = models.CharField(
        max_length=20,
        choices=FontFamily.choices,
        default=FontFamily.INHERIT,
    )
    font_weight = models.PositiveSmallIntegerField(
        choices=FontWeight.choices,
        default=FontWeight.NORMAL,
        verbose_name=_("Review text weight"),
    )
    reviewer_name_weight = models.PositiveSmallIntegerField(
        choices=FontWeight.choices,
        default=FontWeight.NORMAL,
    )
    link_color = models.CharField(
        max_length=20,
        default="#898989",
        validators=[validate_css_color],
        verbose_name=_("'Read more' link colour"),
    )

    # Header (place name + rating summary)
    heading_font_size = models.PositiveSmallIntegerField(
        default=18,
        validators=[MinValueValidator(12), MaxValueValidator(48)],
    )
    heading_font_weight = models.PositiveSmallIntegerField(
        choices=FontWeight.choices,
        default=FontWeight.NORMAL,
    )
    heading_color = models.CharField(
        max_length=20,
        blank=True,
        default="",
        validators=[validate_css_color],
        help_text=_("Blank = use text_color."),
    )
    heading_alignment = models.CharField(
        max_length=10,
        choices=Alignment.choices,
        default=Alignment.CENTER,
    )
    thumbnail_radius = models.IntegerField(
        default=6,
        validators=[MinValueValidator(0), MaxValueValidator(76)]
    )
    thumbnail_size = models.IntegerField(
        default=60,
        validators=[MinValueValidator(30), MaxValueValidator(150)]
    )

    # Review card
    border_color = models.CharField(
        max_length=20, default=None, blank=True, null=True)
    card_padding = models.PositiveSmallIntegerField(
        default=16,
        validators=[MinValueValidator(0), MaxValueValidator(24)],
    )
    card_border_radius = models.PositiveSmallIntegerField(
        default=6,
        validators=[MinValueValidator(0), MaxValueValidator(50)],
    )
    card_border_width = models.PositiveSmallIntegerField(
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(6)],
    )
    card_spacing = models.IntegerField(
        default=8, validators=[MinValueValidator(2), MaxValueValidator(24)]
    )
    card_shadow = models.CharField(
        max_length=10,
        choices=Shadow.choices,
        default=Shadow.NONE,
    )
    avatar_size = models.PositiveSmallIntegerField(
        default=32,
        validators=[MinValueValidator(24), MaxValueValidator(56)],
    )
    avatar_shape = models.CharField(
        max_length=10,
        choices=AvatarShape.choices,
        default=AvatarShape.CIRCLE,
    )
    custom_css = models.TextField(
        default="",
        blank=True,
        null=True,
        validators=[validate_css_content],
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["location", "display_type"],
                name="unique_location_display_type",
            ),
        ]

    def __str__(self):
        return f"Widget Settings for {self.location}"


class GooglePlace(ExtraFieldsModelsMixin, models.Model):
    location = models.OneToOneField(
        GhlLocation,
        on_delete=models.CASCADE,
        verbose_name=_("Location"),
    )
    title = models.CharField(
        max_length=255,
    )
    address = models.TextField()
    latitude = models.FloatField()
    longitude = models.FloatField()
    rating = models.FloatField(
        null=True,
        blank=True,
    )
    rating_count = models.IntegerField(
        null=True,
        blank=True,
    )
    category = models.CharField(
        max_length=255,
        blank=True,
    )
    phone_number = models.CharField(
        max_length=50,
        null=True,
        blank=True,
    )
    place_id = models.CharField(
        max_length=255,
    )
    thumbnailUrl = models.CharField(
        max_length=255,

        null=True,
        blank=True
    )

    def __str__(self):
        return f"{self.title} | {self.location}"

    class Meta:
        indexes = [models.Index(fields=["place_id"])]


class Review(ExtraFieldsModelsMixin, models.Model):
    google_place = models.ForeignKey(
        GooglePlace,
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    rating = models.IntegerField()
    date = models.CharField(
        max_length=255,
    )
    iso_date = models.DateTimeField(
        null=True,
        blank=True,
    )
    review = models.TextField(
        blank=True,
    )
    name = models.CharField(
        max_length=255,
    )
    thumbnail = models.URLField(
        max_length=1000,
        blank=True,
        null=True,
    )
    # serper's google review id
    review_id = models.CharField()
    show_review = models.BooleanField(
        default=True
    )

    def __str__(self):
        user_name = self.name if self.name else "Unknown user"
        return f"{self.rating} stars - {user_name}"

    class Meta:
        ordering = ("-iso_date", "-created_at")
        constraints = []
