import re

from django.core.validators import RegexValidator
from django.core.exceptions import ValidationError
import tinycss2

validate_css_color = RegexValidator(
    regex=r"^(#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent)$",
    message="Enter a valid color or transparent",
    code="invalid_color",
)

MAX_CSS_CHARACTERS = 1000
MAX_CSS_LINES = 100

ALLOWED_CSS_CLASSES = frozenset(
    {
        "ghl-rw-root",
        "ghl-rw-header",
        "ghl-rw-content",
        "ghl-rw-place",
        "ghl-rw-card",
        "ghl-rw-text",
        "ghl-rw-stars",
        "ghl-rw-avatar",
        "ghl-rw-card-widget",
    }
)

ALLOWED_CSS_AT_RULES = frozenset(
    {"media", "supports", "keyframes", "-webkit-keyframes"}
)

_CLASS_SELECTOR = re.compile(r"\.([A-Za-z_][A-Za-z0-9_-]*)")
_SELECTOR_SEPARATOR = re.compile(r"(?:\s*[>+~]\s*|\s+)")
_KEYFRAME_SELECTOR = re.compile(
    r"(?:from|to|(?:\d+(?:\.\d+)?|\.\d+)%)"
    r"(?:\s*,\s*(?:from|to|(?:\d+(?:\.\d+)?|\.\d+)%))*",
    re.IGNORECASE,
)


def _validate_selector(selector):
    selectors = selector.split(",")
    if not selectors:
        raise ValidationError("Each CSS selector must target a supported widget class.")

    for selector_part in selectors:
        selector_part = selector_part.strip()
        if not selector_part:
            raise ValidationError("CSS selectors must not be empty.")

        position = 0
        found_class = False
        expect_class = True
        while position < len(selector_part):
            if expect_class:
                match = _CLASS_SELECTOR.match(selector_part, position)
                if not match:
                    raise ValidationError(
                        "Only supported widget class selectors are allowed; "
                        "HTML tags, IDs, and attribute selectors are not allowed."
                    )

                class_name = match.group(1)
                if class_name not in ALLOWED_CSS_CLASSES:
                    raise ValidationError(
                        f'Unsupported CSS class ".{class_name}".'
                    )

                found_class = True
                position = match.end()
                expect_class = False
                continue

            # Compound selector such as ".ghl-rw-card.ghl-rw-text": the next
            # class follows directly, with no combinator in between.
            if selector_part.startswith(".", position):
                expect_class = True
                continue

            separator = _SELECTOR_SEPARATOR.match(selector_part, position)
            if not separator:
                raise ValidationError(
                    "Only supported widget class selectors are allowed; "
                    "HTML tags, IDs, and attribute selectors are not allowed."
                )

            position = separator.end()
            expect_class = True

        if expect_class or not found_class:
            raise ValidationError("Each CSS selector must target a supported widget class.")


def _raise_parse_error(node):
    message = getattr(node, "message", "Invalid CSS syntax.")
    source_line = getattr(node, "source_line", None)
    if source_line is not None:
        message = f"{message} (line {source_line})"
    raise ValidationError(message)


def _validate_balanced_blocks(value):
    depth = 0
    position = 0
    quote = None

    while position < len(value):
        char = value[position]

        if quote is not None:
            if char == "\\":
                position += 2
                continue
            if char == quote:
                quote = None
        elif value.startswith("/*", position):
            comment_end = value.find("*/", position + 2)
            if comment_end == -1:
                return
            position = comment_end + 2
            continue
        elif char in {"'", '"'}:
            quote = char
        elif char == "\\":
            position += 2
            continue
        elif char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth < 0:
                raise ValidationError("CSS blocks must have matching braces.")

        position += 1

    if depth:
        raise ValidationError("CSS blocks must have matching braces.")


def _validate_declarations(content):
    declarations = tinycss2.parse_declaration_list(
        content,
        skip_comments=True,
        skip_whitespace=True,
    )
    for declaration in declarations:
        if declaration.type == "error":
            _raise_parse_error(declaration)
        if declaration.type != "declaration":
            raise ValidationError("Only CSS declarations are allowed in CSS rules.")


def _validate_keyframes(at_rule):
    if not at_rule.prelude:
        raise ValidationError(f'@{at_rule.lower_at_keyword} requires an animation name.')
    if at_rule.content is None:
        raise ValidationError(f'@{at_rule.lower_at_keyword} requires a block.')

    keyframes = tinycss2.parse_rule_list(
        at_rule.content,
        skip_comments=True,
        skip_whitespace=True,
    )
    for keyframe in keyframes:
        if keyframe.type == "error":
            _raise_parse_error(keyframe)
        if keyframe.type != "qualified-rule":
            raise ValidationError("Only keyframe rules are allowed in a keyframes block.")

        selector = tinycss2.serialize(keyframe.prelude).strip()
        if not _KEYFRAME_SELECTOR.fullmatch(selector):
            raise ValidationError("Keyframes must use from, to, or percentage selectors.")
        _validate_declarations(keyframe.content)


def _validate_rule_list(rules):
    for rule in rules:
        if rule.type == "error":
            _raise_parse_error(rule)

        if rule.type == "at-rule":
            at_rule_name = rule.lower_at_keyword
            if at_rule_name not in ALLOWED_CSS_AT_RULES:
                raise ValidationError(f'Unsupported CSS at-rule "@{at_rule_name}".')

            if at_rule_name in {"keyframes", "-webkit-keyframes"}:
                _validate_keyframes(rule)
                continue

            if rule.content is None:
                raise ValidationError(f'@{at_rule_name} requires a block.')

            nested_rules = tinycss2.parse_rule_list(
                rule.content,
                skip_comments=True,
                skip_whitespace=True,
            )
            _validate_rule_list(nested_rules)
            continue

        if rule.type != "qualified-rule":
            raise ValidationError("Only CSS rules are allowed.")

        selector = tinycss2.serialize(rule.prelude).strip()
        _validate_selector(selector)
        _validate_declarations(rule.content)


def validate_css_content(value):
    if value is None:
        return value
    if not isinstance(value, str):
        raise ValidationError("Custom CSS must be text.")

    character_count = len(value)
    if character_count > MAX_CSS_CHARACTERS:
        raise ValidationError(
            f"Custom CSS must be {MAX_CSS_CHARACTERS} characters or fewer."
        )

    line_count = len(re.split(r"\r\n|\r|\n", value))
    if line_count > MAX_CSS_LINES:
        raise ValidationError(f"Custom CSS must be {MAX_CSS_LINES} lines or fewer.")

    if re.search(r"</\s*style", value, re.IGNORECASE):
        raise ValidationError("HTML style-closing tags are not allowed in custom CSS.")

    _validate_balanced_blocks(value)

    rules = tinycss2.parse_stylesheet(
        value,
        skip_comments=True,
        skip_whitespace=True,
    )
    _validate_rule_list(rules)
    return value