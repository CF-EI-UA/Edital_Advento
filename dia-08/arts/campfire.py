import textwrap

from .base import Art


class CampfireArt(Art):
    template = (
        textwrap.dedent(r"""
               (
                )
               (  (
                   )
             (    (  ,,
              ) /\ -(
            (  // | (`'
          _ -.;_/ \\--._
         (_;-// | \ \-'.\
         ( `.__ _  ___,')
          `'(_ )_)(_)_)'
        """)
        .strip("\n")
    )

    def __init__(self):
        super().__init__("Fogueira")

    def get_template(self, phase):
        linhas = self.template.splitlines()

        def colorir(linha, cor_base, detalhes):
            return "".join(
                f"[[color:{detalhes.get(simbolo, cor_base)}]]{simbolo}[[/color]]"
                if simbolo != " "
                else simbolo
                for simbolo in linha
            )

        cores_da_chama = {
            "(": "bright_red",
            ")": "red",
            "/": "bright_yellow",
            "\\": "yellow",
            "-": "bright_red",
            "|": "bright_white",
            ",": "bright_yellow",
            "`": "yellow",
            "'": "bright_yellow",
        }
        for indice in range(7):
            linhas[indice] = colorir(
                linhas[indice],
                ("red", "bright_red", "yellow")[indice % 3],
                cores_da_chama,
            )
        detalhes_madeira = {
            "(": "bright_red",
            ")": "bright_red",
            "_": "bright_yellow",
            "-": "bright_red",
            ".": "bright_yellow",
            ";": "red",
            "/": "red",
            "\\": "bright_yellow",
            "|": "bright_white",
            "'": "yellow",
            "`": "bright_yellow",
            ",": "bright_red",
        }
        cores_madeira = ("yellow", "yellow", "red", "bright_red")
        for indice in range(7, len(linhas)):
            linhas[indice] = colorir(
                linhas[indice],
                cores_madeira[indice - 7],
                detalhes_madeira,
            )
        return "\n".join(linhas)
