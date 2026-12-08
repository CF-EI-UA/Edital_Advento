import textwrap

from .base import Art


class ReindeerArt(Art):
    template = textwrap.dedent(r'''
 ,_)/
   (-'
 .-'\
  "'\'"""""'),
     )/---,(
     / \  / |
    ''').strip("\n")

    def __init__(self):
        super().__init__("Rena")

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
            {"_": "bright_yellow", ")": "bright_yellow", "/": "bright_white"},
            {"(": "bright_red", "-": "yellow", "'": "bright_yellow"},
            {".": "bright_red", "-": "yellow", "'": "bright_yellow", "\\": "bright_white"},
            {'"': "bright_yellow", "\\": "bright_red", ")": "yellow", ",": "bright_yellow"},
            {")": "bright_yellow", "/": "bright_white", "-": "yellow", ",": "bright_red", "(": "red"},
            {"/": "bright_yellow", "\\": "yellow", "|": "bright_red"},
        )
        for indice, (linha, paleta) in enumerate(zip(linhas, paletas)):
            linhas[indice] = colorir(linha, "yellow", paleta)
        return "\n".join(linhas)
