import textwrap

from .base import Art


class GingerbreadArt(Art):
    template = textwrap.dedent(r"""
       ,-.
     _(*_*)_
    (_  o  _)
      / o \
     (_/ \_)
    """).strip("\n")

    def __init__(self):
        super().__init__("Boneco de Gengibre")

    def get_template(self, phase):
        linhas = self.template.splitlines()
        cores_do_ciclo = ("red", "yellow", "green", "cyan", "blue", "magenta")
        indice_botao = 0
        paletas = (
            {"-": "bright_white", ",": "bright_white", ".": "bright_white"},
            {"*": "bright_white", "_": "bright_white"},
            {"o": "cycle", "_": "bright_white"},
            {"o": "cycle", "/": "bright_white", "\\": "bright_white"},
            {"_": "bright_white", "/": "bright_white", "\\": "bright_white"},
        )
        for indice, (linha, detalhes) in enumerate(zip(linhas, paletas)):
            linha_colorida = []
            for simbolo in linha:
                if detalhes.get(simbolo) == "cycle":
                    deslocamento = 0 if indice_botao == 0 else len(cores_do_ciclo) // 2
                    cor = cores_do_ciclo[(phase + deslocamento) % len(cores_do_ciclo)]
                    linha_colorida.append(
                        f"[[color:{cor}]]{simbolo}[[/color]]"
                    )
                    indice_botao += 1
                elif simbolo != " ":
                    cor = detalhes.get(simbolo, "bright_white")
                    linha_colorida.append(
                        f"[[color:{cor}]]{simbolo}[[/color]]"
                    )
                else:
                    linha_colorida.append(simbolo)
            linhas[indice] = "".join(linha_colorida)
        return "\n".join(linhas)
