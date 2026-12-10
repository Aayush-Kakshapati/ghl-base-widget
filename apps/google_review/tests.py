from django.core.exceptions import ValidationError
from django.test import SimpleTestCase

from .validators import validate_css_color, validate_css_content


class CssColorValidatorTests(SimpleTestCase):
	def test_accepts_supported_css_colors(self):
		for color in ("#abc", "#abcd", "#aabbcc", "#aabbccdd", "transparent"):
			with self.subTest(color=color):
				validate_css_color(color)


class CssContentValidatorTests(SimpleTestCase):
	def test_accepts_widget_class_rules_and_allowed_at_rules(self):
		css = """
.ghl-rw-root > .ghl-rw-card,
.ghl-rw-stars { color: red; }
@media (min-width: 600px) {
    .ghl-rw-content { display: grid; }
}
@supports (display: grid) {
    .ghl-rw-card-widget { display: grid; }
}
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
@-webkit-keyframes fade { 0% { opacity: 0; } 100% { opacity: 1; } }
"""
		self.assertEqual(validate_css_content(css), css)

	def test_rejects_non_widget_selectors_and_html_attributes(self):
		for selector in (
			"div",
			"#widget",
			"*",
			".unknown",
			".ghl-rw-root[href]",
			".ghl-rw-root[onclick='run()']",
		):
			with self.subTest(selector=selector), self.assertRaises(ValidationError):
				validate_css_content(f"{selector} {{ color: red; }}")

	def test_rejects_unsupported_at_rules_and_malformed_css(self):
		for css in (
			"@import url(https://example.com/style.css);",
			"@font-face { font-family: example; }",
			".ghl-rw-root { color: red;",
			"@media (min-width: 600px) { .ghl-rw-root { color: red; }",
			".ghl-rw-root { color: red; }}",
		):
			with self.subTest(css=css), self.assertRaises(ValidationError):
				validate_css_content(css)

	def test_ignores_braces_in_strings_comments_and_escapes(self):
		css = r"""
.ghl-rw-root { content: "}"; color: red; }
.ghl-rw-card { content: \}; color: blue; } /* { ignored } */
"""
		self.assertEqual(validate_css_content(css), css)

	def test_rejects_html_style_closing_tag(self):
		with self.assertRaises(ValidationError):
			validate_css_content(".ghl-rw-root { content: '</style>'; }")

	def test_enforces_character_and_line_limits(self):
		with self.assertRaises(ValidationError):
			validate_css_content(" " * 1001)

		with self.assertRaises(ValidationError):
			validate_css_content("\n" * 100)

	def test_rejects_invalid_css_colors(self):
		for color in ("#12", "red", "#transparent", "#aabbcctransparent"):
			with self.subTest(color=color), self.assertRaises(ValidationError):
				validate_css_color(color)
