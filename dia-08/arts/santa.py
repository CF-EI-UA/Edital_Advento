import textwrap

from .base import Art


class SantaArt(Art):
    template = textwrap.dedent(r"""
  .-""-.
 /,..___\
() {_____}
  (/-@-@-\)
  {`-=^=-'}
  {  `-'  }
   {     }
    `---´
    """).strip("\n")

    def __init__(self):
        super().__init__("Pai Natal")

    def get_template(self, phase):
        linhas = self.template.splitlines()

        def colorir(linha, cor_base, detalhes):
            return "".join(
                f"[[color:{detalhes.get(simbolo, cor_base)}]]{simbolo}[[/color]]"
                if simbolo != " "
                else simbolo
                for simbolo in linha
            )

        paletas = (
            ("bright_red", {".": "bright_white"}),
            ("bright_red", {".": "bright_white", ",": "bright_white"}),
            ("bright_yellow", {"{": "bright_white", "}": "bright_white", "_": "bright_white"}),
            ("yellow", {"(": "bright_white", ")": "bright_white", "@": "bright_blue"}),
            ("bright_white", {}),
            ("bright_white", {}),
            ("bright_white", {}),
            ("bright_white", {}),

        )
        for indice, (linha, (cor_base, detalhes)) in enumerate(
            zip(linhas, paletas)
        ):
            linhas[indice] = colorir(linha, cor_base, detalhes)
        return "\n".join(linhas)
