import textwrap

from .base import Art


class CandyCaneArt(Art):
    template = textwrap.dedent(r"""
                _..._
              .'\\ //`,
             /\\.'``'.=",
            / \/     ;==|
           /\\/    .'\`,`
          / \/     `""`
         /\\/
        /\\/
       /\ /
      /\\/
     /`\/
     \\/
      `
    """).strip("\n")

    def __init__(self):
        super().__init__("Bengala doce")

    def get_template(self, phase):
        cores = ("bright_white", "bright_red")
        return "\n".join(
            f"[[color:{cores[indice % len(cores)]}]]{linha}[[/color]]"
            for indice, linha in enumerate(self.template.splitlines())
        )
