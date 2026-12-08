import re
import textwrap
from typing import ClassVar

from .settings import BACKGROUND_COLOR


class Arte:
    """Arte ASCII com marcadores opcionais de cor."""

    modelo = ""
    cores: ClassVar[dict[str, int | str]] = {
        "black": 30,
        "red": 31,
        "green": 32,
        "yellow": 33,
        "blue": 34,
        "magenta": 35,
        "cyan": 36,
        "white": 37,
        "bright_black": 90,
        "bright_red": 91,
        "bright_green": 92,
        "bright_yellow": 93,
        "bright_blue": 94,
        "bright_magenta": 95,
        "bright_cyan": 96,
        "bright_white": 97,
        "brick_brown": "38;5;130",
    }
    cores_de_fundo: ClassVar[dict[str, int]] = {
        "black": 40,
        "red": 41,
        "green": 42,
        "yellow": 43,
        "blue": 44,
        "magenta": 45,
        "cyan": 46,
        "white": 47,
        "bright_black": 100,
        "bright_red": 101,
        "bright_green": 102,
        "bright_yellow": 103,
        "bright_blue": 104,
        "bright_magenta": 105,
        "bright_cyan": 106,
        "bright_white": 107,
    }
    ciclo_de_cores = ("red", "yellow", "green", "cyan", "blue", "magenta")
    marcador = re.compile(
        r"\[\[(?:(color|fg|bg):([a-z_]+)|(cycle|/color|/fg|/bg|/cycle))\]\]"
    )
    cor_de_fundo = BACKGROUND_COLOR

    # Nome em inglês mantido por compatibilidade com o código existente.
    template = modelo
    colors = cores
    background_colors = cores_de_fundo
    color_cycle = ciclo_de_cores
    marker = marcador
    background_color = cor_de_fundo

    def __init__(self, name):
        self.name = name

    def obter_modelo(self, fase):
        return self.template

    def get_template(self, phase):
        return self.obter_modelo(phase)

    @classmethod
    def analisar(cls, modelo):
        modelo = modelo.strip("\r\n")
        linhas = [[]]
        pilha = []
        estilo = (None, None)
        posicao = 0

        def adicionar_texto(texto):
            for caractere in texto:
                if caractere == "\n":
                    linhas.append([])
                else:
                    linhas[-1].append((caractere, estilo))

        for resultado in cls.marcador.finditer(modelo):
            adicionar_texto(modelo[posicao : resultado.start()])
            etiqueta, valor, token = resultado.groups()
            if etiqueta in ("color", "fg"):
                if valor not in cls.cores:
                    raise ValueError(f"Cor desconhecida: {valor}")
                pilha.append((etiqueta, estilo))
                estilo = (valor, estilo[1])
            elif etiqueta == "bg":
                if valor not in cls.cores_de_fundo:
                    raise ValueError(f"Cor de fundo desconhecida: {valor}")
                pilha.append((etiqueta, estilo))
                estilo = (estilo[0], valor)
            elif token == "cycle":
                pilha.append(("cycle", estilo))
                estilo = ("cycle", estilo[1])
            else:
                closing = token[1:]
                if not pilha or pilha[-1][0] != closing:
                    raise ValueError(f"Marcador de cor sem correspondência: {token}")
                _, estilo = pilha.pop()
            posicao = resultado.end()

        adicionar_texto(modelo[posicao:])
        if pilha:
            raise ValueError(f"Marcador de cor não fechado: {pilha[-1][0]}")
        return linhas

    @classmethod
    def parse(cls, template):
        return cls.analisar(template)

    @classmethod
    def posicionar(cls, modelo, largura, altura):
        linhas = cls.analisar(modelo)
        tela = [[(" ", None) for _ in range(largura)] for _ in range(altura)]

        while linhas and not linhas[0]:
            linhas.pop(0)
        while linhas and not linhas[-1]:
            linhas.pop()
        if not linhas:
            return tela

        largura_arte = max((len(linha) for linha in linhas), default=0)
        if largura_arte > largura:
            origem_esquerda = (largura_arte - largura) // 2
        else:
            origem_esquerda = 0
        esquerda = (largura - largura_arte) // 2

        if len(linhas) > altura:
            inicio = (len(linhas) - altura) // 2
            linhas = linhas[inicio : inicio + altura]
        topo = (altura - len(linhas)) // 2

        for indice_linha, linha in enumerate(linhas):
            if largura_arte > largura:
                linha_visivel = linha[origem_esquerda : origem_esquerda + largura]
                esquerda_visivel = 0
            else:
                linha_visivel = linha
                esquerda_visivel = esquerda
            tela[topo + indice_linha][
                esquerda_visivel : esquerda_visivel + len(linha_visivel)
            ] = linha_visivel
        return tela

    @classmethod
    def colocar_frase(
        cls,
        tela,
        frase,
        randomizador,
        posicao=None,
        posicao_anterior=None,
        linhas_permitidas=None,
        caracteres_destacados=(),
        cor_destacada="bright_yellow",
        cor_padrao="bright_white",
    ):
        altura = len(tela)
        largura = len(tela[0]) if altura else 0
        if largura < 1 or altura < 1 or not frase:
            return posicao

        linhas = textwrap.wrap(
            frase,
            width=largura,
            break_long_words=True,
            break_on_hyphens=False,
        )
        if not linhas:
            return posicao

        def cabe_na_posicao(esquerda, topo):
            if topo + len(linhas) > altura:
                return False
            for indice_linha, linha in enumerate(linhas):
                if esquerda + len(linha) > largura:
                    return False
                for deslocamento in range(len(linha)):
                    if tela[topo + indice_linha][esquerda + deslocamento][0] != " ":
                        return False
            return True

        if posicao is not None:
            if isinstance(posicao, list):
                posicao_escolhida = (
                    posicao
                    if all(
                        0 <= topo < altura
                        and 0 <= esquerda
                        and esquerda + len(linha) <= largura
                        and all(
                            tela[topo][esquerda + deslocamento][0] == " "
                            for deslocamento in range(len(linha))
                        )
                        for esquerda, topo, linha in posicao
                    )
                    else None
                )
            else:
                esquerda, topo = posicao
                if cabe_na_posicao(esquerda, topo):
                    posicao_escolhida = posicao
                else:
                    posicao_escolhida = None
        else:
            if linhas_permitidas is not None:
                linhas_candidatas = [
                    topo for topo in linhas_permitidas if 0 <= topo < altura
                ]
            else:
                linhas_candidatas = list(range(altura))
            candidatos = [
                (esquerda, topo)
                for topo in linhas_candidatas
                for esquerda in range(largura)
                if cabe_na_posicao(esquerda, topo)
                and (posicao_anterior is None or (esquerda, topo) != posicao_anterior)
            ]
            if not candidatos:
                candidatos = [
                    (esquerda, topo)
                    for topo in linhas_candidatas
                    for esquerda in range(largura)
                    if cabe_na_posicao(esquerda, topo)
                ]
            posicao_escolhida = randomizador.choice(candidatos) if candidatos else None

        if posicao_escolhida is None:
            linhas_fragmentadas = []
            linhas_usadas = set()
            for linha in linhas:
                corredores = []
                for topo in range(altura):
                    esquerda = 0
                    while esquerda < largura:
                        while esquerda < largura and tela[topo][esquerda][0] != " ":
                            esquerda += 1
                        inicio = esquerda
                        while esquerda < largura and tela[topo][esquerda][0] == " ":
                            esquerda += 1
                        fim = esquerda
                        if fim - inicio >= len(linha):
                            corredores.append((inicio, fim, topo))
                corredores = [
                    corredor
                    for corredor in corredores
                    if corredor[2] not in linhas_usadas
                ] or corredores
                if not corredores:
                    return None
                inicio, fim, topo = randomizador.choice(corredores)
                esquerda = randomizador.randint(inicio, fim - len(linha))
                linhas_fragmentadas.append((esquerda, topo, linha))
                linhas_usadas.add(topo)

            posicao_escolhida = linhas_fragmentadas

        if isinstance(posicao_escolhida, list):
            contagens_caracteres = {}
            for esquerda, topo, linha in posicao_escolhida:
                for deslocamento, caractere in enumerate(linha):
                    y = topo
                    x = esquerda + deslocamento
                    _, fundo = tela[y][x][1] or (None, None)
                    if isinstance(caracteres_destacados, dict):
                        ocorrencia = contagens_caracteres.get(caractere, 0) + 1
                        contagens_caracteres[caractere] = ocorrencia
                        cor = caracteres_destacados.get(
                            (caractere, ocorrencia),
                            caracteres_destacados.get(caractere, cor_padrao),
                        )
                    else:
                        cor = (
                            cor_destacada
                            if caractere in caracteres_destacados
                            else cor_padrao
                        )
                    tela[y][x] = (caractere, (cor, fundo))
            return posicao_escolhida

        if posicao_escolhida is None:
            return None

        esquerda, topo = posicao_escolhida
        contagens_caracteres = {}
        for indice_linha, linha in enumerate(linhas):
            for deslocamento, caractere in enumerate(linha):
                y = topo + indice_linha
                x = esquerda + deslocamento
                _, fundo = tela[y][x][1] or (None, None)
                if isinstance(caracteres_destacados, dict):
                    ocorrencia = contagens_caracteres.get(caractere, 0) + 1
                    contagens_caracteres[caractere] = ocorrencia
                    cor = caracteres_destacados.get(
                        (caractere, ocorrencia),
                        caracteres_destacados.get(caractere, cor_padrao),
                    )
                else:
                    cor = (
                        cor_destacada
                        if caractere in caracteres_destacados
                        else cor_padrao
                    )
                tela[y][x] = (caractere, (cor, fundo))
        return posicao_escolhida

    @classmethod
    def layout(cls, template, width, height):
        return cls.posicionar(template, width, height)

    @classmethod
    def colorir(cls, celulas, fase):
        saida = []
        ativo = None
        for caractere, estilo in celulas:
            cor, fundo = estilo or (None, None)
            if cor == "cycle":
                cor = cls.ciclo_de_cores[fase % len(cls.ciclo_de_cores)]
            fundo_efetivo = fundo if fundo is not None else cls.cor_de_fundo
            estilo_atual = (cor, fundo_efetivo)
            if estilo_atual != ativo:
                if ativo is not None:
                    saida.append("\x1b[0m")
                codigos = []
                if cor is not None:
                    codigos.append(str(cls.cores[cor]))
                if fundo_efetivo is not None:
                    if fundo_efetivo not in cls.cores_de_fundo:
                        raise ValueError(f"Cor de fundo desconhecida: {fundo_efetivo}")
                    codigos.append(str(cls.cores_de_fundo[fundo_efetivo]))
                if codigos:
                    saida.append(f"\x1b[{';'.join(codigos)}m")
                ativo = estilo_atual
            saida.append(caractere)
        if ativo is not None:
            saida.append("\x1b[0m")
        return "".join(saida)

    @classmethod
    def colorize(cls, cells, phase):
        return cls.colorir(cells, phase)

    @classmethod
    def renderizar(cls, tela, fase):
        return "\n".join(cls.colorir(linha, fase) for linha in tela)

    @classmethod
    def render_canvas(cls, canvas, phase):
        return cls.renderizar(canvas, phase)


# Nome curto em português. Art fica como alias para não quebrar integrações antigas.
Art = Arte
