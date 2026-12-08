import textwrap

from .base import Art


class LightsArt(Art):
    template = (
        textwrap.dedent(r"""
    .--._.--.--.__.--.--.__.--.--.__.--.--._.--.
  _(_      _Y_      _Y_      _Y_      _Y_      _)_
 [___]    [___]    [___]    [___]    [___]    [___]
 /:' \    /:' \    /:' \    /:' \    /:' \    /:' \
|::   |  |::   |  |::   |  |::   |  |::   |  |::   |
\::.  /  \::.  /  \::.  /  \::.  /  \::.  /  \::.  /
 \::./    \::./    \::./    \::./    \::./    \::./
  '='      '='      '='      '='      '='      '='
    """)
        .strip("\n")
    )

    def __init__(self):
        super().__init__("Luzes")

    def get_template(self, phase):
        color = self.ciclo_de_cores[phase % len(self.ciclo_de_cores)]
        template = self.template
        segments = (
            ("", "/", ":' ", "\\"),
            ("", "|", "::   ", "|"),
            ("", "\\", "::.  ", "/"),
            (" ", "\\", "::.", "/"),
        )
        for leading, left, interior, right in segments:
            segment = f"{leading}{left}{interior}{right}"
            styled_segment = (
                f"{leading}[[color:{color}]]{left}[[/color]]"
                f"[[bg:{color}]]{interior}[[/bg]]"
                f"[[color:{color}]]{right}[[/color]]"
            )
            template = template.replace(segment, styled_segment)
        template = template.replace(
            "'='",
            f"[[color:{color}]]'='[[/color]]",
        )
        return template
