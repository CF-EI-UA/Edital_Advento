import ctypes
import math
import os
import random
import select
import shutil
import sys
import time

from arts import (
    ARTES,
    CampfireArt,
    CandyCaneArt,
    ChristmasTreeArt,
    LightsArt,
    MessagesArt,
    Neve,
    ReindeerArt,
    SantaArt,
    SnowflakeArt,
    GingerbreadArt,
)
from arts.base import Art

ATRASO_QUADRO = 0.08
FRASE_DETI = "Não existe DETI, sem EI."
FRASE_INFORMATICA = "Um curso, uma família, INFORMÁTICA."
DURACOES_ESPECIFICAS = {
    ChristmasTreeArt: 4.0,
    CandyCaneArt: 4.0,
    SnowflakeArt: 4.0,
    CampfireArt: 4.0,
    LightsArt: 4.0,
    MessagesArt: 4.0,
    SantaArt: 4.0,
    ReindeerArt: 4.0,
    GingerbreadArt: 4.0,
}
FRASES_INSPIRADORAS = (
    "Um curso, uma família, INFORMÁTICA.",
    "Minha tara não é faina, mas eu encho com prazer.",
    "1, 2, 3: F0d4-S3 MARTIMMM",
    "Não é um bug, é uma feature.",
    "Não existe DETI, sem EI.",
)


def ativar_cores_ansi():
    if os.name != "nt":
        return
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.GetStdHandle(-11)
    mode = ctypes.c_uint()
    if not kernel32.GetConsoleMode(handle, ctypes.byref(mode)):
        raise ctypes.WinError(ctypes.get_last_error())
    if not kernel32.SetConsoleMode(handle, mode.value | 0x0004):
        raise ctypes.WinError(ctypes.get_last_error())


def carregar_frases():
    return list(FRASES_INSPIRADORAS)


def escolher_frase(frases, frase_anterior, randomizador):
    alternativas = [frase for frase in frases if frase != frase_anterior]
    return randomizador.choice(alternativas or frases)


def enter_premido():
    if os.name == "nt":
        import msvcrt

        while msvcrt.kbhit():
            tecla = msvcrt.getwch()
            if tecla == "\r":
                return True
            if tecla in ("\x00", "\xe0"):
                msvcrt.getwch()
        return False

    pronto, _, _ = select.select([sys.stdin], [], [], 0)
    if pronto:
        return bool(sys.stdin.readline())
    return False


def desenhar_quadro(
    arte,
    neve,
    largura,
    altura,
    fase,
    frase=None,
    randomizador=None,
    estado_frase=None,
    deslocamento=0,
):
    margem = 2 if altura >= 8 else 1
    altura_arte = max(1, altura - (2 * margem))
    arte_centrado = Art.layout(
        arte.get_template(fase),
        largura,
        altura_arte,
    )
    tela = [[(" ", None) for _ in range(largura)] for _ in range(altura)]
    for indice_linha, linha in enumerate(arte_centrado):
        tela[margem + indice_linha] = linha
    if (
        not isinstance(arte, MessagesArt)
        and frase
        and randomizador is not None
        and estado_frase is not None
    ):
        caracteres_destacados = ()
        cor_padrao = "bright_white"
        if frase == FRASE_DETI:
            caracteres_destacados = {
                ("E", 1): "bright_white",
                ("E", 2): "brick_brown",
                "I": "bright_green",
            }
        elif frase == FRASE_INFORMATICA:
            caracteres_destacados = {
                caractere: "bright_green"
                for caractere in "INFORMÁTICA"
            }
        posicao_anterior = estado_frase["posicao_anterior"]
        posicao = estado_frase["posicao"]
        posicao_escolhida = Art.colocar_frase(
            tela,
            frase,
            randomizador,
            posicao=posicao,
            posicao_anterior=posicao_anterior,
            linhas_permitidas=[
                linha for linha in range(altura)
                if linha < margem or linha >= margem + altura_arte
            ],
            caracteres_destacados=caracteres_destacados,
            cor_destacada="bright_green",
            cor_padrao=cor_padrao,
        )
        estado_frase["posicao"] = posicao_escolhida
        estado_frase["posicao_anterior"] = None
    for x, y, simbolo in neve.advance(largura, altura):
        if tela[y][x][0] == " ":
            estilo = tela[y][x][1] or (None, None)
            tela[y][x] = (simbolo, ("bright_white", estilo[1]))
    if deslocamento:
        tela_deslocada = [[(" ", None) for _ in range(largura)] for _ in range(altura)]
        for y, linha in enumerate(tela):
            deslocamento_linha = (
                deslocamento[y]
                if isinstance(deslocamento, (list, tuple))
                else deslocamento
            )
            for x, celula in enumerate(linha):
                destino = x + deslocamento_linha
                tem_estilo_de_fundo = celula[1] is not None and celula[1][1] is not None
                if 0 <= destino < largura and (
                    celula[0] != " " or tem_estilo_de_fundo
                ):
                    tela_deslocada[y][destino] = celula
        tela = tela_deslocada
    return Art.render_canvas(tela, fase)


def transicionar_entre_artes(
    arte_anterior,
    arte_seguinte,
    neve,
    largura,
    altura,
    fase,
    frase_anterior,
    estado_anterior,
    frase_seguinte,
    estado_seguinte,
    randomizador,
):
    passos = max(4, min(12, largura // 10))
    atraso_maximo = 3

    def mostrar(arte, frase, estado, deslocamento):
        imagem = desenhar_quadro(
            arte,
            neve,
            largura,
            altura,
            fase,
            frase,
            randomizador,
            estado,
            deslocamento,
        )
        sys.stdout.write("\x1b[2J\x1b[H" + imagem)
        sys.stdout.flush()
        return not enter_premido()

    def deslocamentos_da_onda(passo, entrando):
        deslocamentos = []
        for linha in range(altura):
            atraso = int((1 + math.sin(linha * 0.65)) * 1.5)
            progresso = max(0, min(passos, passo - atraso))
            distancia = largura * progresso // passos
            if entrando:
                distancia = largura - distancia
            direcao = -1 if (linha // 3) % 2 == 0 else 1
            if entrando:
                direcao *= -1
            deslocamentos.append(direcao * distancia)
        return deslocamentos

    for passo in range(1, passos + atraso_maximo + 1):
        deslocamento = deslocamentos_da_onda(passo, entrando=False)
        if not mostrar(
            arte_anterior,
            frase_anterior,
            estado_anterior,
            deslocamento,
        ):
            return False
        time.sleep(0.035)

    for passo in range(1, passos + atraso_maximo + 1):
        deslocamento = deslocamentos_da_onda(passo, entrando=True)
        if not mostrar(
            arte_seguinte,
            frase_seguinte,
            estado_seguinte,
            deslocamento,
        ):
            return False
        time.sleep(0.035)
    return True


def executar():
    if not sys.stdout.isatty():
        print("Execute este programa num terminal interativo.", file=sys.stderr)
        return 1
    ativar_cores_ansi()
    neve = Neve()
    randomizador = random.Random()
    frases = carregar_frases()
    estado_frase = {
        "frase": escolher_frase(frases, None, randomizador),
        "posicao": None,
        "posicao_anterior": None,
    }
    ordem_artes = list(ARTES)
    randomizador.shuffle(ordem_artes)
    indice_arte = 0
    inicio = time.monotonic()
    inicio_arte = inicio
    classe_arte = ordem_artes[indice_arte]
    duracao_arte = DURACOES_ESPECIFICAS[classe_arte]
    sys.stdout.write("\x1b[?25l")
    try:
        while True:
            tamanho = shutil.get_terminal_size((80, 24))
            largura = max(1, tamanho.columns)
            altura = max(1, tamanho.lines - 1)
            agora = time.monotonic()
            decorrido = agora - inicio
            if agora - inicio_arte >= duracao_arte:
                classe_anterior = classe_arte
                frase_anterior = estado_frase["frase"]
                estado_frase_anterior = estado_frase.copy()
                indice_arte += 1
                if indice_arte >= len(ordem_artes):
                    ultima_arte = ordem_artes[indice_arte - 1]
                    randomizador.shuffle(ordem_artes)
                    if ordem_artes[0] is ultima_arte:
                        ordem_artes[0], ordem_artes[1] = ordem_artes[1], ordem_artes[0]
                    indice_arte = 0
                classe_arte = ordem_artes[indice_arte]
                duracao_arte = DURACOES_ESPECIFICAS[classe_arte]
                estado_frase["posicao_anterior"] = estado_frase["posicao"]
                estado_frase["posicao"] = None
                estado_frase["frase"] = escolher_frase(
                    frases,
                    estado_frase["frase"],
                    randomizador,
                )
                if not transicionar_entre_artes(
                    classe_anterior(),
                    classe_arte(),
                    neve,
                    largura,
                    altura,
                    int(decorrido * 3),
                    frase_anterior,
                    estado_frase_anterior,
                    estado_frase["frase"],
                    estado_frase,
                    randomizador,
                ):
                    return 0
                inicio_arte = time.monotonic()
            arte = classe_arte()
            fase_cor = int(decorrido * 3)
            imagem = desenhar_quadro(
                arte,
                neve,
                largura,
                altura,
                fase_cor,
                estado_frase["frase"],
                randomizador,
                estado_frase,
            )
            sys.stdout.write("\x1b[2J\x1b[H" + imagem)
            sys.stdout.flush()
            if enter_premido():
                return 0
            time.sleep(ATRASO_QUADRO)
    except KeyboardInterrupt:
        return 0
    finally:
        sys.stdout.write("\x1b[0m\x1b[?25h\n")
        sys.stdout.flush()


def enable_ansi():
    return ativar_cores_ansi()


def draw_frame(art, snowfall, width, height, phase):
    return desenhar_quadro(art, snowfall, width, height, phase)


def run():
    return executar()


if __name__ == "__main__":
    raise SystemExit(executar())
