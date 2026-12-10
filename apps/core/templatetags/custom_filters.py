from django import template
from django.utils.dateparse import parse_datetime
from django.utils.timezone import is_aware, make_aware

register = template.Library()

@register.filter(name="speaker_color")
def speaker_color(value):
    speaker_colors = {
                    "spk_0": "#f3f3f3",
                    "spk_1": "#1B71F5",
                    "spk_2": "#A133FF"
                }
    val = speaker_colors.get(value)
    return val if val else "#f3f3f3"

@register.filter(name="speaker_label")
def speaker_label(value):
    speaker_labels = {
                    "spk_0": "Caller 1",
                    "spk_1": "Caller 2",
                    "spk_2": "Caller 3"
                }
    val = speaker_labels.get(value)
    return val if val else "Unknown"

@register.filter(name="text_color_by_speaker")
def text_color_by_speaker(value):
    speaker_colors = {
                    "spk_0": "#000000",
                    "spk_1": "#FFFFFF",
                    "spk_2": "#FFFFFF"
                }
    val = speaker_colors.get(value)
    return val if val else "#000000"

@register.filter(name="format_datetime")
def format_datetime(value):
    if not value or value == "":
        return ""
    if value == "N/A":
        return value
    
    ret = parse_datetime(value)
    if not is_aware(ret):
        ret = make_aware(ret)
    return ret.strftime("%Y-%m-%d %I:%M%p")