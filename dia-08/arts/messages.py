from .base import Art


class MessagesArt(Art):
    template = r"""+-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.+
|                                          |
|    Um curso, uma família, INFORMÁTICA.   |
|                                          |
+-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.+"""

    cores_intermitentes = (
        "bright_red",
        "bright_yellow",
        "bright_green",
        "bright_cyan",
        "bright_blue",
        "bright_magenta",
    )

    def __init__(self):
        super().__init__("Mensagens")

    def get_template(self, phase):
        linhas = self.template.splitlines()
        indice_estrela = 0
        for indice in (0, len(linhas) - 1):
            decoracao = []
            for simbolo in linhas[indice]:
                if simbolo == ".":
                    cor = self.cores_intermitentes[
                        (phase + indice_estrela) % len(self.cores_intermitentes)
                    ]
                    decoracao.append(
                        f"[[color:{cor}]]*[[/color]]"
                    )
                    indice_estrela += 1
                else:
                    decoracao.append(simbolo)
            linhas[indice] = "".join(decoracao)

        texto = "Um curso, uma família, INFORMÁTICA."
        texto_colorido = texto.replace(
            "INFORMÁTICA",
            "[[color:bright_green]]INFORMÁTICA[[/color]]",
        )
        linhas[2] = linhas[2].replace(
            texto,
            f"[[color:bright_white]]{texto_colorido}[[/color]]",
        )
        return "\n".join(linhas)
