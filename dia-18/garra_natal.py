"""Máquina de Garra de Natal - um minijogo para o terminal.

1. Escreve o teu nome.
2. Tens 90 segundos para apanhar o maior número de insígnias com a garra.
   As insígnias são as das matrículas do Código de Faina (nós e rede), e de
   vez em quando aparece uma insígnia secreta.
3. Usa os enfeites que ganhaste para decorar a árvore de Natal.
   A árvore fica guardada (arvore_natal.json), por isso podes continuar a
   decorá-la de jogo para jogo.
4. No menu vês a leaderboard da sessão e podes jogar outra vez.

Controlos na máquina:
    <- / A      mover a garra para a esquerda
    -> / D      mover a garra para a direita
    ESPAÇO      largar a garra
    Q           terminar já e ir para a árvore

Controlos na árvore:
    setas       escolher o lugar na árvore
    1 a 6 / TAB escolher o enfeite
    ESPAÇO      pendurar o enfeite      X   tirar o enfeite
    I           inspecionar os enfeites (arte em detalhe)
    Q           guardar e voltar ao menu

Só usa a biblioteca padrão. Corre com:
    python garra_natal.py               (neste terminal)
    python garra_natal.py --nova-janela (abre uma janela de terminal nova)
    python garra_natal.py --arvore      (vai direto à árvore)
    python garra_natal.py --ascii       (só caracteres simples, p/ consolas antigas)
"""

import json
import os
import random
import re
import sys
import time

try:  # retratos das personagens da insígnia secreta (ficheiro personagens.py)
    from personagens import PERSONAGENS, ALFABETO
except ImportError:
    PERSONAGENS, ALFABETO = [], ""

# ----------------------------------------------------------------------------
# Cores (ANSI)
# ----------------------------------------------------------------------------
RESET = "\x1b[0m"
BOLD = "\x1b[1m"
VERMELHO = "\x1b[91m"
VERDE = "\x1b[92m"
VERDE_ESC = "\x1b[32m"
AMARELO = "\x1b[93m"
CASTANHO = "\x1b[33m"
AZUL = "\x1b[94m"
MAGENTA = "\x1b[95m"
CIANO = "\x1b[96m"
BRANCO = "\x1b[97m"
CINZA = "\x1b[90m"
INVERSO = "\x1b[7m"
TIJOLO = "\x1b[38;2;190;80;45m"        # cor tijolo
VERDE_CURSO = "\x1b[38;2;40;170;80m"   # verde do curso
FUNDO_VERDE = "\x1b[48;2;20;90;45m"
CASTANHO_NO = "\x1b[38;2;150;95;45m"
BRANCO_CRU = "\x1b[38;2;235;225;200m"
VERDE_REDE = "\x1b[38;2;30;140;70m"
FUNDO_TIJOLO = "\x1b[48;2;140;55;30m"
LUZES = [TIJOLO, VERDE_CURSO, BRANCO_CRU, AMARELO]   # cores do curso
LEMA = "Um curso, uma família: Informática"

BANNER = [
    '  ___   _   ___ ___    _     ___   _     ___ _   ___ _  _   _   ',
    ' / __| /_\\ | _ \\ _ \\  /_\\   |   \\ /_\\   | __/_\\ |_ _| \\| | /_\\  ',
    '| (_ |/ _ \\|   /   / / _ \\  | |) / _ \\  | _/ _ \\ | || .` |/ _ \\ ',
    ' \\___/_/ \\_\\_|_\\_|_\\/_/ \\_\\ |___/_/ \\_\\ |_/_/ \\_\\___|_|\\_/_/ \\_\\',
]

ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")


def visivel(texto):
    """Comprimento do texto tal como aparece no ecrã (sem códigos de cor)."""
    return len(ANSI.sub("", texto))


def cor(c, texto):
    return c + texto + RESET


# ----------------------------------------------------------------------------
# Símbolos: Unicode (bonito) ou ASCII (para consolas antigas)
#   Usa Unicode no Windows Terminal, macOS e Linux. Força ASCII com --ascii.
# ----------------------------------------------------------------------------
UNICODE = ("--ascii" not in sys.argv
           and (os.name != "nt" or "WT_SESSION" in os.environ or "--unicode" in sys.argv))

if UNICODE:
    G = dict(tl="╭", tr="╮", bl="╰", br="╯", h="─", v="│",
             dtl="╔", dtr="╗", dbl="╚", dbr="╝", dh="═", dv="║",
             lt="├", rt="┤", cheio="█", vazio="░", ponto="·", estrela="★",
             luz="●", barra_d="╱", barra_e="╲", trilho="═", parede="│",
             carro="╞╤╡", cabo="│", aberta="╱┴╲", fechada="╲┬╱", tronco="█")
else:
    G = dict(tl=".", tr=".", bl="'", br="'", h="-", v="|",
             dtl="+", dtr="+", dbl="+", dbr="+", dh="=", dv="|",
             lt="|", rt="|", cheio="#", vazio="-", ponto=".", estrela="*",
             luz="o", barra_d="/", barra_e="\\", trilho="=", parede="|",
             carro="[T]", cabo="|", aberta="/^\\", fechada=">-<", tronco="#")

SIMBOLOS = (["&", "◎", "◎", "◎", "▦", "★"] if UNICODE
            else ["&", "@", "@", "@", "#", "$"])


def caixa(linhas, largura, titulo="", c=None, dupla=False):
    """Moldura à volta de umas linhas. Fica com largura + 2 colunas."""
    c = c or (TIJOLO + BOLD)
    p = "d" if dupla else ""
    tl, tr, bl, br = G[p + "tl"], G[p + "tr"], G[p + "bl"], G[p + "br"]
    h, v = G[p + "h"], G[p + "v"]
    if titulo:
        t = f" {titulo} "
        topo = cor(c, tl + h * 2) + cor(AMARELO + BOLD, t) + cor(c, h * (largura - 2 - len(t)) + tr)
    else:
        topo = cor(c, tl + h * largura + tr)
    out = [topo]
    for l in linhas:
        out.append(cor(c, v) + l + " " * max(0, largura - visivel(l)) + cor(c, v))
    out.append(cor(c, bl + h * largura + br))
    return out


def lado_a_lado(esq, dir_, largura_esq, espaco=2):
    """Junta duas colunas de linhas."""
    n = max(len(esq), len(dir_))
    out = []
    for i in range(n):
        a = esq[i] if i < len(esq) else ""
        b = dir_[i] if i < len(dir_) else ""
        out.append(a + " " * (largura_esq - visivel(a) + espaco) + b)
    return out


def ria(frame, largura):
    """3 linhas: salinas nas pontas e um moliceiro a navegar na ria."""
    barco = ["     |\\     ",
             " \\___|_\\___/ ",
             "  \\_FAINA_/  "]
    sal = ["   _    ",
           "  / \\_  ",
           " /___\\_\\"]
    espelho = str.maketrans("/\\", "\\/")
    linhas = [[" "] * largura for _ in range(3)]
    for x in range(largura):
        linhas[2][x] = cor(AZUL if (x + frame // 3) % 4 else CIANO, "~")
    for y, l in enumerate(sal):
        dir_ = l[::-1].translate(espelho)
        for dx in range(len(l)):
            if l[dx] != " ":
                linhas[y][dx] = cor(BRANCO_CRU + BOLD, l[dx])
            if dir_[dx] != " ":
                linhas[y][largura - len(l) + dx] = cor(BRANCO_CRU + BOLD, dir_[dx])
    lb = len(barco[0])
    ini = len(sal[0]) + 1
    pista = max(1, largura - 2 * ini - lb)
    bx = ini + (frame // 4) % pista
    cores_barco = [TIJOLO + BOLD, TIJOLO + BOLD, VERDE_CURSO + BOLD]
    for y, l in enumerate(barco):
        for dx, ch in enumerate(l):
            if ch != " ":
                linhas[y][bx + dx] = cor(cores_barco[y], ch)
    return ["".join(l) for l in linhas]


def retrato(i, apagado=False):
    """Retrato de uma personagem em meios-blocos (2 píxeis por carácter).

    O fundo é transparente, para o retrato ficar por cima do fundo do
    terminal como o resto da arte. No modo ASCII usa espaços com cor de fundo.
    Se apagado, fica só a sombra da personagem.
    """
    p = PERSONAGENS[i]
    cores = []
    for h in p["paleta"]:
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
        if apagado:
            r, g, b = 48, 52, 50
        cores.append((r, g, b))
    px = [[None if ch == " " else cores[ALFABETO.index(ch)] for ch in linha]
          for linha in p["pixeis"]]
    linhas = []
    for y in range(0, len(px), 2):
        cima, baixo = px[y], px[y + 1] if y + 1 < len(px) else [None] * len(px[y])
        partes = []
        for a, b in zip(cima, baixo):
            if a is None and b is None:
                partes.append(" ")
            elif not UNICODE:
                m = a or b
                partes.append("\x1b[48;2;%d;%d;%dm \x1b[0m" % m)
            elif a is None:
                partes.append("\x1b[38;2;%d;%d;%dm▄\x1b[0m" % b)
            elif b is None:
                partes.append("\x1b[38;2;%d;%d;%dm▀\x1b[0m" % a)
            else:
                partes.append("\x1b[38;2;%d;%d;%dm\x1b[48;2;%d;%d;%dm▀\x1b[0m" % (a + b))
        linhas.append("".join(partes))
    return linhas


def beep():
    """Um beep (só para a insígnia secreta). Não pára o jogo."""
    if os.name == "nt":
        import threading
        import winsound

        def tocar():
            for f in (880, 1175, 1568):
                winsound.Beep(f, 120)
        threading.Thread(target=tocar, daemon=True).start()
    else:
        sys.stdout.write("\a")
        sys.stdout.flush()


def carregar_leaderboard():
    try:
        with open(FICHEIRO_LEADERBOARD, encoding="utf-8") as fh:
            dados = json.load(fh)
        return [e for e in dados if isinstance(e, dict) and "nome" in e]
    except (OSError, ValueError):
        return []


def guardar_leaderboard(placar):
    with open(FICHEIRO_LEADERBOARD, "w", encoding="utf-8") as fh:
        json.dump(placar, fh, indent=1, ensure_ascii=False)


# Números grandes para a contagem decrescente
NUMEROS = {
    3: ["####", "   #", " ###", "   #", "####"],
    2: ["####", "   #", "####", "#   ", "####"],
    1: ["  # ", " ## ", "  # ", "  # ", " ###"],
    0: ["  #  ###  #", "  # #   # #", "  # ##### #", "# # #   #  ", " #  #   # #"],
}


# ----------------------------------------------------------------------------
# Prémios: (nome, símbolo, cor, pontos, aderência, raridade)
#   aderência = probabilidade de a garra o agarrar bem (0 a 1)
#   raridade  = peso no sorteio de bolinhas para a máquina
# ----------------------------------------------------------------------------
PREMIOS = [
    ("Nó de Azelha", "&", TIJOLO + FUNDO_VERDE, 10, 0.85, 34),
    ("Coxim verde", "@", VERDE, 15, 0.80, 28),
    ("Coxim castanho", "@", CASTANHO_NO, 25, 0.70, 20),
    ("Coxim branco cru", "@", BRANCO_CRU, 40, 0.60, 12),
    ("Rede de Mestre", "#", VERDE_REDE, 80, 0.45, 6),
    ("Insígnia secreta", "$", AMARELO, 200, 0.30, 0),  # só aparece às vezes
]
CHANCE_SECRETA = 0.35   # probabilidade de aparecer quando a máquina é cheia
ESTRELA = len(PREMIOS) - 1   # a insígnia secreta


def simbolo(idx):
    return PREMIOS[idx][2] + BOLD + SIMBOLOS[idx] + RESET


# ----------------------------------------------------------------------------
# Dimensões
# ----------------------------------------------------------------------------
L = 30          # largura interior da máquina
A = 15          # altura interior da máquina
SAIDA = 4       # colunas 0..SAIDA-1 são o buraco dos prémios
PAREDE = SAIDA  # coluna da parede que separa a saída das bolinhas
LINHAS_PILHA = 4
TEMPO_JOGO = 90        # segundos de cada jogo
COMBO_MAX = 3.0        # multiplicador máximo do combo
FPS = 0.06
JANELA = (100, 36)     # tamanho com que a janela nova abre
VERSAO_ARVORE = 2      # muda quando os prémios mudam
FICHEIRO_LEADERBOARD = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                    "leaderboard.json")
FICHEIRO_ARVORE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                               "arvore_natal.json")


# ----------------------------------------------------------------------------
# Ecrã: desenha um bloco de linhas centrado no terminal
# ----------------------------------------------------------------------------
def tamanho_terminal():
    try:
        t = os.get_terminal_size()
        return t.columns, t.lines
    except OSError:
        return JANELA


class Ecra:
    def __init__(self):
        self.ultimo_tamanho = None

    def mostrar(self, linhas):
        col, lin = tamanho_terminal()
        largura = max(visivel(l) for l in linhas)
        altura = len(linhas)
        if (col, lin) != self.ultimo_tamanho:
            sys.stdout.write("\x1b[2J")
            self.ultimo_tamanho = (col, lin)
        if largura > col or altura > lin:
            sys.stdout.write("\x1b[H\x1b[2J" + cor(AMARELO + BOLD,
                f"A janela é pequena demais ({col}x{lin}). "
                f"Aumenta-a para pelo menos {largura}x{altura}."))
            sys.stdout.flush()
            self.ultimo_tamanho = None
            return
        x = (col - largura) // 2 + 1
        y = (lin - altura) // 2 + 1
        out = []
        for i, l in enumerate(linhas):
            out.append(f"\x1b[{y + i};{x}H" + l + RESET
                       + " " * (largura - visivel(l)))
        sys.stdout.write("".join(out))
        sys.stdout.flush()


def aumentar_janela():
    """Tenta pôr a janela com o tamanho do jogo (se ainda for pequena)."""
    col, lin = tamanho_terminal()
    c, l = JANELA
    if col >= c and lin >= l:
        return
    if os.name == "nt":
        os.system(f"mode con: cols={max(col, c)} lines={max(lin, l)}")
    else:
        sys.stdout.write(f"\x1b[8;{max(lin, l)};{max(col, c)}t")


# ----------------------------------------------------------------------------
# Teclado sem bloquear (Windows e Unix)
# ----------------------------------------------------------------------------
class Teclado:
    def __enter__(self):
        if os.name == "nt":
            import msvcrt
            self.msvcrt = msvcrt
        else:
            import termios
            import tty
            self.fd = sys.stdin.fileno()
            self.antigo = termios.tcgetattr(self.fd)
            tty.setcbreak(self.fd)
        return self

    def __exit__(self, *exc):
        if os.name != "nt":
            import termios
            termios.tcsetattr(self.fd, termios.TCSADRAIN, self.antigo)

    def teclas(self):
        """Devolve a lista de teclas carregadas desde a última chamada."""
        res = []
        if os.name == "nt":
            setas = {"K": "esq", "M": "dir", "H": "cima", "P": "baixo"}
            while self.msvcrt.kbhit():
                c = self.msvcrt.getwch()
                if c in ("\x00", "\xe0"):
                    res.append(setas.get(self.msvcrt.getwch(), ""))
                else:
                    res.append(c)
        else:
            import select
            setas = {"\x1b[D": "esq", "\x1b[C": "dir", "\x1b[A": "cima", "\x1b[B": "baixo"}
            while select.select([sys.stdin], [], [], 0)[0]:
                dados = os.read(self.fd, 64).decode(errors="ignore")
                i = 0
                while i < len(dados):
                    if dados[i:i + 3] in setas:
                        res.append(setas[dados[i:i + 3]])
                        i += 3
                    else:
                        res.append(dados[i])
                        i += 1
        return [{"\r": "enter", "\n": "enter", "\t": "tab",
                 "\x08": "apagar", "\x7f": "apagar"}.get(t, t) for t in res]


# ----------------------------------------------------------------------------
# Neve a cair dos lados
# ----------------------------------------------------------------------------
class Neve:
    def __init__(self, altura, largura=9, n=10):
        self.altura, self.largura = altura, largura
        self.flocos = [[random.randrange(largura), random.randrange(altura), random.randrange(2)]
                       for _ in range(n * 2)]
        self.frame = 0

    def avancar(self):
        self.frame += 1
        if self.frame % 3:
            return
        for f in self.flocos:
            f[1] += 1
            if random.random() < 0.3:
                f[0] = max(0, min(self.largura - 1, f[0] + random.choice((-1, 1))))
            if f[1] >= self.altura:
                f[0], f[1] = random.randrange(self.largura), 0

    def faixa(self, linha, lado):
        s = [" "] * self.largura
        for x, y, l in self.flocos:
            if l == lado and y == linha:
                s[x] = cor(BRANCO, "*" if (x + y) % 3 else G["ponto"])
        return "".join(s)


# ----------------------------------------------------------------------------
# Jogo da garra
# ----------------------------------------------------------------------------
class Jogo:
    def __init__(self, nome="Jogador"):
        self.nome = nome
        self.grelha = {}          # (linha, coluna) -> índice do prémio
        self.encher_maquina()
        self.x = L // 2           # posição da garra
        self.y = 1                # linha da cabeça da garra
        self.estado = "parado"
        self.segurado = None
        self.inicio = time.time() + 3          # contagem 3, 2, 1
        self.fim_tempo = self.inicio + TEMPO_JOGO
        self.bolas = 0
        self.combo = 0             # insígnias seguidas sem falhar
        self.melhor_combo = 0
        self.ultimo_ganho = 0
        self.pontos = 0
        self.colecao = {}
        # personagem da insígnia secreta em jogo (escolhida em encher_maquina)
        self.personagem = getattr(self, "personagem", None)
        self.personagens = []      # personagens apanhadas neste jogo
        self.mensagem = f"Força, {nome}! Apanha o máximo de insígnias em {TEMPO_JOGO} s."
        if self.secreta_apareceu:
            self.mensagem = f"{G['estrela']} Há uma insígnia secreta na máquina! Força, {nome}!"
        self.frame = 0
        self.premio_a_cair = None  # [linha, índice] do prémio a cair na saída
        self.ultimo_premio = None
        self.brilho = 0            # frames a piscar depois de ganhar
        self.inclinacao = 0        # -1 / 0 / 1 para desenhar o joystick
        self.neve = Neve(28)

    # --- máquina -----------------------------------------------------------
    def sortear(self):
        pesos = [p[5] for p in PREMIOS]
        return random.choices(range(len(PREMIOS)), weights=pesos)[0]

    def encher_maquina(self):
        for linha in range(A - LINHAS_PILHA, A):
            for col in range(PAREDE + 1, L):
                if (linha, col) not in self.grelha:
                    self.grelha[(linha, col)] = self.sortear()
        for _ in range(6):  # algumas insígnias soltas em cima da pilha
            col = random.randrange(PAREDE + 1, L)
            self.grelha[(self.topo(col), col)] = self.sortear()
        self.secreta_apareceu = False
        livre = getattr(self, "personagem", None) is None   # nenhuma secreta em jogo
        if livre and ESTRELA not in self.grelha.values() and random.random() < CHANCE_SECRETA:
            col = random.randrange(PAREDE + 1, L)
            self.grelha[(self.topo(col), col)] = ESTRELA
            self.secreta_apareceu = True
            # cada insígnia secreta é uma personagem, escolhida ao calhas
            self.personagem = random.randrange(len(PERSONAGENS)) if PERSONAGENS else None

    def parede(self, linha, col):
        return col == PAREDE and linha >= A - LINHAS_PILHA - 1

    def ocupado(self, linha, col):
        return linha >= A or (linha, col) in self.grelha or self.parede(linha, col)

    def topo(self, col):
        """Linha onde uma bolinha largada nesta coluna vai parar."""
        linha = 0
        while not self.ocupado(linha + 1, col):
            linha += 1
        return linha

    # --- lógica ------------------------------------------------------------
    def restante(self):
        return max(0.0, min(TEMPO_JOGO, self.fim_tempo - time.time()))

    def atualizar(self, teclas):
        self.frame += 1
        self.neve.avancar()
        self.brilho = max(0, self.brilho - 1)
        if self.frame % 4 == 0:
            self.inclinacao = 0
        if "q" in teclas or "\x1b" in teclas:
            self.estado = "fim"
            return

        if time.time() < self.inicio:
            return
        if self.estado == "parado":
            if self.restante() <= 0:
                self.mensagem = "Acabou o tempo!"
                if self.premio_a_cair is None:
                    self.estado = "fim"
                return
            if "esq" in teclas or "a" in teclas:
                self.x = max(1, self.x - 1)
                self.inclinacao = -1
            if "dir" in teclas or "d" in teclas:
                self.x = min(L - 2, self.x + 1)
                self.inclinacao = 1
            if " " in teclas:
                self.estado = "descer"
                self.mensagem = "Lá vai a garra..."

        elif self.estado == "descer":
            if self.ocupado(self.y + 1, self.x):
                self.estado = "agarrar"
                self.espera = 6
            else:
                self.y += 1

        elif self.estado == "agarrar":
            self.espera -= 1
            if self.espera <= 0:
                self.tentar_agarrar()
                self.estado = "subir"

        elif self.estado in ("subir", "voltar"):
            if self.segurado is not None and self.x > SAIDA:
                aderencia = PREMIOS[self.segurado][4]
                risco = 0.10 if self.estado == "subir" else 0.04
                if random.random() < (1 - aderencia) * risco:
                    self.deixar_cair()
            if self.estado == "subir":
                if self.y > 1:
                    self.y -= 1
                else:
                    self.estado = "voltar"
            elif self.x > 1:
                self.x -= 1
            else:
                self.estado = "largar"

        elif self.estado == "largar":
            if self.segurado is not None:
                # tentativa certa: o combo sobe
                self.combo += 1
                self.melhor_combo = max(self.melhor_combo, self.combo)
                self.premio_a_cair = [self.y + 1, self.segurado, self.multiplicador()]
                self.segurado = None
            else:
                # tentativa falhada: o combo volta a zero
                if self.combo >= 2:
                    self.mensagem += f"  Perdeste o combo x{self.combo}!"
                self.combo = 0
            self.terminar_jogada()

        if self.premio_a_cair is not None:
            self.premio_a_cair[0] += 1
            if self.premio_a_cair[0] >= A:
                self.ganhar(self.premio_a_cair[1], self.premio_a_cair[2])
                self.premio_a_cair = None

    def tentar_agarrar(self):
        linha = self.y + 1
        # bolinha mesmo por baixo, senão as do lado (mais difíceis)
        for col, fator in [(self.x, 1.0), (self.x - 1, 0.6), (self.x + 1, 0.6)]:
            idx = self.grelha.get((linha, col))
            if idx is not None:
                if random.random() < PREMIOS[idx][4] * fator:
                    del self.grelha[(linha, col)]
                    self.segurado = idx
                    self.mensagem = f"Agarraste: {PREMIOS[idx][0]}! Não a deixes cair..."
                else:
                    self.mensagem = "A garra escorregou... Nada!"
                return
        self.mensagem = "A garra fechou no vazio."

    def deixar_cair(self):
        idx = self.segurado
        self.segurado = None
        self.grelha[(self.topo(self.x), self.x)] = idx
        self.mensagem = f"Oh não! {PREMIOS[idx][0]} caiu da garra!"

    def multiplicador(self):
        """x1 na 1.ª, x1.5 na 2.ª seguida, x2 na 3.ª... até COMBO_MAX."""
        return min(COMBO_MAX, 1 + 0.5 * max(0, self.combo - 1))

    def ganhar(self, idx, mult=1.0):
        nome, _, _, base, _, _ = PREMIOS[idx]
        pts = int(round(base * mult))
        self.ultimo_ganho = pts
        self.pontos += pts
        self.bolas += 1
        self.colecao[idx] = self.colecao.get(idx, 0) + 1
        self.ultimo_premio = idx
        self.brilho = 30
        self.mensagem = f"Ganhaste: {nome}! +{pts} pontos"
        if mult > 1:
            self.mensagem += f"  COMBO x{self.combo} (pontos x{mult:g})"
        if idx == ESTRELA:
            if self.personagem is not None:
                quem = PERSONAGENS[self.personagem]["nome"]
                self.personagens.append(self.personagem)
                self.mensagem = f"{G['estrela']} INSÍGNIA SECRETA: {quem}! +{pts} pontos"
                self.personagem = None
            else:
                self.mensagem += f"  {G['estrela']} A INSÍGNIA SECRETA! {G['estrela']}"
            beep()

    def terminar_jogada(self):
        self.estado = "parado"
        self.y = 1
        if sum(1 for (_, c) in self.grelha if c > PAREDE) < 40:
            self.encher_maquina()
            self.mensagem += "  (Máquina reabastecida!)"
            if self.secreta_apareceu:
                self.mensagem += f"  {G['estrela']} Apareceu uma insígnia secreta!"

    # --- desenho -----------------------------------------------------------
    def desenhar(self):
        W = L + 4                        # largura da máquina com as paredes
        f = self.frame
        V = VERDE_CURSO + BOLD
        luz = lambda i: LUZES[(i + f // 4) % len(LUZES)]
        # riscas tijolo e verde, as cores do curso, a andar
        riscas = lambda n, a, b: "".join(
            cor((TIJOLO if ((i + f // 3) // 2) % 2 else VERDE_CURSO) + BOLD, G["dh"])
            for i in range(n))

        m = []
        # telhado com grinalda e letreiro
        m.append("   " + cor(V, G["tl"] + G["h"] * (W - 8) + G["tr"]) + "   ")
        m.append("  " + cor(V, G["barra_d"]) + "".join(
            cor(luz(i) + BOLD, G["luz"]) if i % 2 == 0 else cor(VERDE_ESC, "~")
            for i in range(W - 6)) + cor(V, G["barra_e"]) + "  ")
        e = G["estrela"]
        letreiro = f"{e}  GARRA  DA  FAINA  {e}"
        piscar = BOLD + (TIJOLO if (f // 8) % 2 else AMARELO)
        m.append(" " + cor(V, G["barra_d"]) + " " + cor(piscar, letreiro.center(W - 6)) + " "
                 + cor(V, G["barra_e"]) + " ")
        m.append(cor(TIJOLO + BOLD, G["dtl"]) + riscas(W - 2, 0, 0) + cor(TIJOLO + BOLD, G["dtr"]))

        R = lambda t: cor(TIJOLO + BOLD, t)
        # interior
        sobreposicao = self.sobreposicao()
        for linha in range(A):
            celulas = [" "] * L
            for c in range(L):
                if self.parede(linha, c):
                    celulas[c] = cor(CINZA, G["parede"])
                elif (linha, c) in self.grelha:
                    celulas[c] = simbolo(self.grelha[(linha, c)])
            if linha == 0:
                celulas = [cor(CINZA, G["trilho"])] * L
            self.desenhar_garra(linha, celulas)
            if self.premio_a_cair and self.premio_a_cair[0] == linha:
                celulas[1] = simbolo(self.premio_a_cair[1])
            for (sl, sc), txt in sobreposicao.items():
                if sl == linha:
                    celulas[sc] = txt
            brilho = (linha + f // 6) % 9 == 0
            vidro = cor(BRANCO + BOLD, ":") if brilho else cor(CIANO, G["v"])
            m.append(R(G["dv"]) + vidro + "".join(celulas) + vidro + R(G["dv"]))

        # fundo: saída + painel de controlo
        m.append(R(G["dv"]) + cor(BRANCO, G["lt"]) + cor(AMARELO + BOLD, "SAÍDA")
                 + cor(BRANCO, G["h"] * (L - 5) + G["rt"]) + R(G["dv"]))
        for p in self.painel():
            m.append(R(G["dv"]) + cor(BRANCO, G["v"]) + p + cor(BRANCO, G["v"]) + R(G["dv"]))
        m.append(R(G["dv"]) + cor(BRANCO, G["bl"] + G["h"] * L + G["br"]) + R(G["dv"]))
        m.append(R(G["dbl"]) + riscas(W - 2, 0, 0) + R(G["dbr"]))
        pe = cor(CINZA + BOLD, G["tronco"] * 2)
        m.append("  " + pe + " " * (W - 8) + pe + "  ")

        # informação à direita
        r = self.restante()
        cor_tempo = VERMELHO + BOLD if r < 10 and (f // 5) % 2 else AMARELO + BOLD
        cheio = int(round(25 * r / TEMPO_JOGO))
        barra = cor(cor_tempo, G["cheio"] * cheio) + cor(CINZA, G["vazio"] * (25 - cheio))
        relogio = f"{int(r) // 60}:{int(r) % 60:02d}"
        placar = caixa([
            f" Jogador  {cor(BRANCO + BOLD, self.nome)}",
            f" Tempo    {cor(cor_tempo, relogio)}",
            f" {barra}",
            f" Insígn.  {cor(VERDE + BOLD, f'{self.bolas:<5}')} Pontos {cor(VERDE + BOLD, str(self.pontos))}",
            f" Combo    {self.texto_combo()}",
        ], 27, "PLACAR")
        enfeites = []
        for i, (nome, s, c, pts, _, _) in enumerate(PREMIOS):
            n = self.colecao.get(i, 0)
            marca = cor(BOLD + BRANCO, f"x{n}") if n else cor(CINZA, G["ponto"] * 2)
            enfeites.append(f" {simbolo(i)} {nome:<16}{pts:>4} {marca}")
        info = (["", ""] + placar + caixa(enfeites, 27, "INSÍGNIAS", c=VERDE_CURSO + BOLD)
                + ["",
                   cor(CINZA, "  ← →  A D   mover a garra" if UNICODE else "  <- ->  A D  mover a garra"),
                   cor(CINZA, "  ESPAÇO     largar"),
                   cor(CINZA, "  Q          terminar já")])

        corpo = []
        for i, linha in enumerate(m):
            corpo.append(self.neve.faixa(i, 0) + linha + self.neve.faixa(i, 1))
        linhas = lado_a_lado(corpo, info, 9 + W + 9, 1)
        largura = 9 + W + 9 + 1 + 27 - 2 + 2
        linhas += ria(f, largura + 2)
        prompt = cor(VERDE_CURSO + BOLD, "faina@informatica") + cor(BRANCO, ":~$ ")
        linhas += caixa([" " + prompt + self.mensagem[:largura - 23]], largura, c=CINZA)
        return linhas

    def texto_combo(self):
        if self.combo < 1:
            return cor(CINZA, "-")
        prox = min(COMBO_MAX, 1 + 0.5 * self.combo)
        chama = (AMARELO if (self.frame // 4) % 2 else TIJOLO) + BOLD
        c = chama if self.combo >= 2 else BRANCO + BOLD
        return cor(c, f"x{self.combo}") + cor(CINZA, f"  próxima x{prox:g}")

    def sobreposicao(self):
        """Coisas desenhadas por cima do interior: contagem e '+pontos'."""
        s = {}
        falta = self.inicio - time.time()
        if falta > -0.6:
            n = max(0, int(falta) + 1) if falta > 0 else 0
            arte = NUMEROS[n if falta > 0 else 0]
            c = [VERDE, VERDE, AMARELO, VERMELHO][min(n, 3)] + BOLD
            larg = len(arte[0])
            for dy, l in enumerate(arte):
                for dx, ch in enumerate(l):
                    if ch == "#":
                        s[(5 + dy, (L - larg) // 2 + dx)] = cor(c, G["cheio"])
        if self.brilho > 0 and self.ultimo_premio is not None:
            texto = f"+{self.ultimo_ganho}"[:SAIDA]
            linha = max(1, A - 2 - (30 - self.brilho) // 3)
            for i, ch in enumerate(texto):
                s[(linha, i)] = cor(AMARELO + BOLD, ch)
        return s

    def painel(self):
        """3 linhas: porta dos prémios, joystick, botão e relógio."""
        # porta dos prémios (mostra o último prémio a piscar)
        dentro = " "
        if self.ultimo_premio is not None and (self.brilho == 0 or (self.brilho // 3) % 2):
            dentro = simbolo(self.ultimo_premio)
        B = lambda t: cor(BRANCO, t)
        porta = [B(G["tl"] + G["h"] * 3 + G["tr"]), B(G["v"] + " ") + dentro + B(" " + G["v"]),
                 B(G["bl"] + G["h"] * 3 + G["br"])]
        # joystick
        bola = G["luz"]
        if self.inclinacao < 0:
            joy = [cor(TIJOLO + BOLD, f" {bola}   "), cor(CINZA, f"  {G['barra_e']}  "), cor(CINZA, " [=] ")]
        elif self.inclinacao > 0:
            joy = [cor(TIJOLO + BOLD, f"   {bola} "), cor(CINZA, f"  {G['barra_d']}  "), cor(CINZA, " [=] ")]
        else:
            joy = [cor(TIJOLO + BOLD, f"  {bola}  "), cor(CINZA, f"  {G['v']}  "), cor(CINZA, " [=] ")]
        # botão (acende enquanto a garra trabalha)
        aceso = self.estado != "parado"
        b = (AMARELO if aceso else VERDE) + BOLD
        botao = [cor(CINZA, " ___ "), cor(CINZA, "(") + cor(b, G["cheio"] * 3) + cor(CINZA, ")"),
                 cor(CINZA, " ''' ")]
        # relógio
        r = int(self.restante())
        c = VERMELHO if r < 10 else AMARELO
        ficha = [cor(c, G["tl"] + G["h"] * 3 + G["tr"]), cor(c, G["v"]) + cor(BOLD + c, f"{r:>3}")
                 + cor(c, G["v"]), cor(c, G["bl"] + G["h"] + "s" + G["h"] + G["br"])]
        linhas = []
        for i in range(3):
            l = " " + porta[i] + "  " + joy[i] + "  " + botao[i] + "  " + ficha[i] + " "
            linhas.append(l + " " * (L - visivel(l)))
        return linhas

    def desenhar_garra(self, linha, celulas):
        x = self.x
        if linha == 0:
            celulas[x - 1:x + 2] = [cor(BRANCO + BOLD, c) for c in G["carro"]]
        elif linha < self.y:
            celulas[x] = cor(CINZA, G["cabo"])
        elif linha == self.y:
            aberta = self.estado in ("parado", "descer")
            cab = G["aberta"] if aberta else G["fechada"]
            for i, c in enumerate(cab):
                celulas[x - 1 + i] = cor(BRANCO + BOLD, c)
            if self.segurado is not None:
                celulas[x] = simbolo(self.segurado)

    def ecra_final(self, recorde=False):
        trofeu = [
            "  ___________  ",
            " '._==_==_=_.' ",
            " .-\\:      /-. ",
            "| (|:.     |) |",
            " '-|:.     |-' ",
            "   \\::.    /   ",
            "    '::. .'    ",
            "      ) (      ",
            "    _.' '._    ",
            "   '-------'   ",
        ]
        c = AMARELO + BOLD if not recorde or (self.frame // 5) % 2 else BRANCO + BOLD
        self.frame += 1
        texto = [
            "", cor(BOLD + TIJOLO, "ACABOU O TEMPO!"), "",
            f"Jogador          {cor(BRANCO + BOLD, self.nome)}",
            f"Insígnias        {cor(VERDE + BOLD, str(self.bolas))}",
            f"Pontos           {cor(VERDE + BOLD, str(self.pontos))}",
            f"Melhor combo     {cor(AMARELO + BOLD, 'x' + str(self.melhor_combo))}", "",
        ]
        if recorde:
            texto += [cor(AMARELO + BOLD, f"{G['estrela']} NOVO RECORDE! {G['estrela']}"), ""]
        if self.colecao:
            texto.append("Insígnias para a árvore:")
            texto.append("  " + "  ".join(f"{simbolo(i)} x{n}" for i, n in sorted(self.colecao.items())))
        else:
            texto.append(cor(CINZA, "Não apanhaste nada... tenta outra vez!"))
        if self.personagens:
            texto += ["", cor(AMARELO + BOLD, f"{G['estrela']} Insígnias secretas:")]
            for i in self.personagens[:3]:
                texto.append("  " + cor(BRANCO + BOLD, PERSONAGENS[i]["nome"]))
            if len(self.personagens) > 3:
                texto.append(cor(CINZA, f"  e mais {len(self.personagens) - 3}"))
        corpo = lado_a_lado([cor(c, t) for t in trofeu], texto, 15, 4)
        linhas = caixa([" " + l for l in corpo] + [""], 64, "FIM DE JOGO", dupla=True)
        linhas += ria(self.frame, 66)
        linhas += ["", centrar(cor(BOLD + AMARELO, "Carrega em ENTER para decorar a árvore de Natal"), 66)]
        return linhas


# ----------------------------------------------------------------------------
# Arte detalhada de cada enfeite (ecrã de inspeção)
#   "tampa": quantas linhas de cima são a tampa metálica (a cinzento)
#   "cores": cor de caracteres especiais; os outros usam a cor do enfeite
# ----------------------------------------------------------------------------
TAMPA = []  # (já não se usa: as insígnias não têm tampa)

# Para trocar a arte de uma insígnia, muda só as "linhas" dela aqui em baixo.
# Cada carácter usa a cor da insígnia, a não ser que esteja em "cores".
ARTE = [
    {   # 1.ª matrícula - Moliço: nó de Azelha, cor de curso (Eng. Informática)
        "linhas": [
            r"          .-'''-.          ",
            r"        .' .~~~. '.        ",
            r"       / .'     '. \       ",
            r"      | /         \ |      ",
            r"      | |         | |      ",
            r"      | \         / |      ",
            r"       \ '.     .' /       ",
            r"        '. '~.~' .'        ",
            r"          '-.X.-'          ",
            r"            /X\            ",
            r"           / X \           ",
            r"          /  X  \          ",
            r"         '~'   '~'         ",
        ],
        "base": None,      # preenchido em baixo (cor tijolo)
        "cores": {"~": None, "X": None},   # verde do curso
        "matricula": "1.ª matrícula  ·  Moliço",
        "texto": ["O primeiro nó, na cor do curso:",
                  "tijolo e verde, Eng. Informática.",
                  "Fica no fundo da lapela direita."],
    },
    {   # 2.ª matrícula - Junco / Caniça: nó de coxim redondo verde
        "linhas": [
            r"         .-~~~~~-.         ",
            r"      .-' .-~~~-. '-.      ",
            r"    .'  .' .-~-. '.  '.    ",
            r"   /   /  / .-. \  \   \   ",
            r"  |   |  |  ( )  |  |   |  ",
            r"   \   \  \ '-' /  /   /   ",
            r"    '.  '. '-~-' .'  .'    ",
            r"      '-. '-~~~-' .-'      ",
            r"         '-~~~~~-'         ",
        ],
        "cores": {"(": CINZA, ")": CINZA, ".": BRANCO, "'": BRANCO},
        "matricula": "2.ª matrícula  ·  Junco / Caniça",
        "texto": ["Coxim redondo verde: a cor do",
                  "junco e de quem ainda é verde",
                  "na arte da Faina."],
    },
    {   # 3.ª matrícula - Moço / Moça: coxim castanho
        "linhas": None,    # igual ao coxim verde (preenchido em baixo)
        "cores": {"(": CINZA, ")": CINZA, ".": BRANCO, "'": BRANCO},
        "matricula": "3.ª matrícula  ·  Moço / Moça",
        "texto": ["Coxim redondo castanho,",
                  "posto ao lado do verde.",
                  "Já é membro de pleno direito!"],
    },
    {   # 4.ª matrícula - Marnoto / Salineira: coxim branco cru
        "linhas": None,
        "cores": {"(": CINZA, ")": CINZA, ".": CINZA, "'": CINZA},
        "matricula": "4.ª matrícula  ·  Marnoto / Salineira",
        "texto": ["Coxim branco cru, símbolo da",
                  "paz e do sal da cidade.",
                  "O algodão não engana!"],
    },
    {   # 5.ª matrícula - Mestre: rede de pescador verde
        "linhas": ["  " + "=" * 24 + "  "]
                  + ["  " + u * 6 + "  " for u in ("\\  /", " \\/ ", " /\\ ", "/  \\") * 2]
                  + ["  " + "\\  /" * 6 + "  ", "  " + " \\/ " * 6 + "  ",
                     "  " + " o  " * 6 + "  "],
        "cores": {"=": CASTANHO, "o": BRANCO},
        "matricula": "5.ª matrícula  ·  Mestre",
        "texto": ["Rede de pescador verde, por",
                  "cima de todas as insígnias.",
                  "Autoridade máxima do Salgado."],
    },
    {   # Insígnia secreta: arte usada só se faltar o ficheiro personagens.py
        "linhas": [
            r"   .-------------------.   ",
            r"   |  ?    ?    ?    ? |   ",
            r"   |                   |   ",
            r"   |    ARTE  EM       |   ",
            r"   |       BREVE...    |   ",
            r"   |                   |   ",
            r"   |  ?    ?    ?    ? |   ",
            r"   '-------------------'   ",
        ],
        "cores": {"?": AMARELO, "-": MAGENTA, "|": MAGENTA, ".": MAGENTA, "'": MAGENTA},
        "matricula": "Edição especial  ·  colecionável",
        "texto": ["Só aparece de vez em quando, e",
                  "cada uma é uma personagem.",
                  "Apanha-as todas!"],
    },
]
for _i in (2, 3):
    ARTE[_i]["linhas"] = ARTE[1]["linhas"]
ARTE[0]["base"] = TIJOLO
ARTE[0]["cores"] = {"~": VERDE_CURSO, "X": VERDE_CURSO}


def arte_enfeite(idx, apagada=False):
    """Linhas coloridas da arte de um enfeite (a cinzento se ainda não o tens)."""
    a = ARTE[idx]
    base = a.get("base") or PREMIOS[idx][2]
    largura = max(len(l) for l in a["linhas"])
    linhas = []
    for l in a["linhas"]:
        l = l.ljust(largura)
        if apagada:
            linhas.append(cor(CINZA, l))
            continue
        linhas.append("".join(
            c if c == " " else cor(a["cores"].get(c, base) + BOLD, c) for c in l))
    return linhas


def raridade(idx):
    """De 1 a 5 estrelas, conforme é difícil de apanhar."""
    aderencia = PREMIOS[idx][4]
    n = max(1, min(5, round((1 - aderencia) * 7)))
    e = G["estrela"]
    return cor(AMARELO + BOLD, e * n) + cor(CINZA, e * (5 - n))


# ----------------------------------------------------------------------------
# Árvore de Natal para decorar
# ----------------------------------------------------------------------------
CAMADAS = [(1, 5), (3, 9), (5, 13)]   # (meia-largura inicial, final) de cada parte
CX = 15                                # coluna do centro da árvore


def forma_arvore():
    """Devolve as linhas da árvore como lista de (meia_largura, é_grinalda)."""
    linhas = []
    for ini, fim in CAMADAS:
        for k, h in enumerate(range(ini, fim + 1)):
            linhas.append((h, k == fim - ini - 1))
    return linhas


def lugares_arvore():
    """Lugares onde se podem pendurar enfeites: lista de (linha, coluna)."""
    lugares = []
    for r, (h, grinalda) in enumerate(forma_arvore()):
        if grinalda:
            continue
        for c in range(CX - h + 1, CX + h):
            if (c - CX + 2 * r) % 4 == 0:
                lugares.append((r, c))
    return lugares


class Arvore:
    def __init__(self, novos=None, novas_personagens=()):
        self.inventario = {}
        self.enfeites = {}                 # (linha, coluna) -> índice do prémio
        self.personagens = {}              # nome -> quantas vezes foi apanhada
        self.carregar()
        for idx, n in (novos or {}).items():
            self.inventario[idx] = self.inventario.get(idx, 0) + n
        for i in novas_personagens:
            nome = PERSONAGENS[i]["nome"]
            self.personagens[nome] = self.personagens.get(nome, 0) + 1
        self.pers_sel = next((i for i, p in enumerate(PERSONAGENS)
                              if p["nome"] in self.personagens), 0)
        self.lugares = lugares_arvore()
        self.cursor = self.lugares[len(self.lugares) // 2]
        self.escolhido = self.primeiro_disponivel()
        self.frame = 0
        self.neve = Neve(32)
        self.mensagem = "Escolhe um lugar com as setas e carrega em ESPAÇO."
        self.a_inspecionar = False
        self.brilhos = []

    # --- guardar / carregar ------------------------------------------------
    def carregar(self):
        try:
            with open(FICHEIRO_ARVORE, encoding="utf-8") as fh:
                dados = json.load(fh)
            n = len(PREMIOS)
            if dados.get("versao") != VERSAO_ARVORE:
                return  # árvore de uma versão antiga (com bolas): começa de novo
            self.inventario = {int(k): v for k, v in dados.get("inventario", {}).items()
                               if int(k) < n}
            self.enfeites = {tuple(map(int, k.split(","))): v
                             for k, v in dados.get("enfeites", {}).items() if v < n}
            self.personagens = dict(dados.get("personagens", {}))
        except (OSError, ValueError):
            pass

    def guardar(self):
        dados = {
            "versao": VERSAO_ARVORE,
            "inventario": {str(k): v for k, v in self.inventario.items() if v},
            "enfeites": {f"{r},{c}": v for (r, c), v in self.enfeites.items()},
            "personagens": self.personagens,
        }
        with open(FICHEIRO_ARVORE, "w", encoding="utf-8") as fh:
            json.dump(dados, fh, indent=1, ensure_ascii=False)

    # --- lógica ------------------------------------------------------------
    def primeiro_disponivel(self):
        for i in range(len(PREMIOS)):
            if self.inventario.get(i, 0) > 0:
                return i
        return 0

    def mover(self, dr, dc):
        r, c = self.cursor
        if dc:
            mesma = [p for p in self.lugares if p[0] == r and (p[1] - c) * dc > 0]
            if mesma:
                self.cursor = min(mesma, key=lambda p: abs(p[1] - c))
        else:
            outras = [p for p in self.lugares if (p[0] - r) * dr > 0]
            if outras:
                alvo = min(abs(p[0] - r) for p in outras)
                linha = [p for p in outras if abs(p[0] - r) == alvo]
                self.cursor = min(linha, key=lambda p: abs(p[1] - c))

    def atualizar(self, teclas):
        """Devolve False quando o jogador quer sair."""
        self.frame += 1
        self.neve.avancar()
        if self.a_inspecionar:
            return self.atualizar_inspecao(teclas)
        for t in teclas:
            if t in ("q", "\x1b"):
                return False
            if t == "i":
                self.a_inspecionar = True
                return True
            if t in ("esq", "a"):
                self.mover(0, -1)
            elif t in ("dir", "d"):
                self.mover(0, 1)
            elif t in ("cima", "w"):
                self.mover(-1, 0)
            elif t in ("baixo", "s"):
                self.mover(1, 0)
            elif t == "tab":
                self.escolhido = (self.escolhido + 1) % len(PREMIOS)
            elif len(t) == 1 and t.isdigit() and 1 <= int(t) <= len(PREMIOS):
                self.escolhido = int(t) - 1
            elif t in (" ", "enter"):
                self.pendurar()
            elif t in ("x", "apagar"):
                self.tirar()
        return True

    def atualizar_inspecao(self, teclas):
        for t in teclas:
            if t in ("i", "q", "\x1b", "enter", "apagar"):
                self.a_inspecionar = False
            elif t in ("cima", "w", "baixo", "s") and self.escolhido == ESTRELA and PERSONAGENS:
                passo = -1 if t in ("cima", "w") else 1
                self.pers_sel = (self.pers_sel + passo) % len(PERSONAGENS)
            elif t in ("esq", "a", "cima", "w"):
                self.escolhido = (self.escolhido - 1) % len(PREMIOS)
            elif t in ("dir", "d", "baixo", "s", "tab", " "):
                self.escolhido = (self.escolhido + 1) % len(PREMIOS)
            elif len(t) == 1 and t.isdigit() and 1 <= int(t) <= len(PREMIOS):
                self.escolhido = int(t) - 1
        return True

    def pendurar(self):
        idx = self.escolhido
        if self.inventario.get(idx, 0) <= 0:
            self.mensagem = f"Não tens {PREMIOS[idx][0]}. Ganha mais na máquina!"
            return
        antigo = self.enfeites.get(self.cursor)
        if antigo is not None:
            self.inventario[antigo] = self.inventario.get(antigo, 0) + 1
        self.enfeites[self.cursor] = idx
        self.inventario[idx] -= 1
        self.mensagem = f"Penduraste: {PREMIOS[idx][0]}."
        if idx == ESTRELA:
            self.mensagem += " A estrela do topo acendeu-se!"

    def tirar(self):
        idx = self.enfeites.pop(self.cursor, None)
        if idx is None:
            self.mensagem = "Não há nenhum enfeite aqui."
        else:
            self.inventario[idx] = self.inventario.get(idx, 0) + 1
            self.mensagem = f"Tiraste: {PREMIOS[idx][0]}."

    # --- desenho -----------------------------------------------------------
    def desenhar_inspecao(self):
        idx = self.escolhido
        nome, _, c, pts, _, _ = PREMIOS[idx]
        tens = self.inventario.get(idx, 0)
        pendurados = sum(1 for v in self.enfeites.values() if v == idx)
        conhecido = tens + pendurados > 0
        arte = arte_enfeite(idx, apagada=not conhecido)
        LA, AL = 41, 22   # tamanho do quadro da arte
        secreta = idx == ESTRELA and PERSONAGENS
        if secreta:
            p = PERSONAGENS[self.pers_sel]
            vezes = self.personagens.get(p["nome"], 0)
            conhecido = vezes > 0
            arte = retrato(self.pers_sel, apagado=not conhecido)
            # placa com o grau e o nome, nas cores do curso
            if conhecido:
                grau, _, nome_p = p["nome"].partition(" ")
                placa = (cor(AMARELO + BOLD, G["estrela"] + " ") + cor(TIJOLO + BOLD, grau.upper())
                         + " " + cor(VERDE_CURSO + BOLD, nome_p.upper()) + cor(AMARELO + BOLD, " " + G["estrela"]))
            else:
                grau = p["nome"].split(" ")[0]
                placa = cor(TIJOLO, grau.upper()) + cor(CINZA, "  ?  ?  ?")
            esp = 40 - visivel(placa)
            arte = arte + [" " * 40, " " * (esp // 2) + placa + " " * (esp - esp // 2)]

        # brilhos a piscar à volta do enfeite
        if self.frame % 4 == 0:
            self.brilhos = [(random.randrange(AL), random.randrange(LA)) for _ in range(6)]
        brilho = "+✦·" if UNICODE else "+*."
        quadro = []
        topo = (AL - len(arte)) // 2
        for y in range(AL):
            i = y - topo
            meio = arte[i] if 0 <= i < len(arte) else ""
            esq = (LA - visivel(meio)) // 2
            margem_esq = [" "] * esq
            margem_dir = [" "] * (LA - esq - visivel(meio))
            if conhecido:
                for by, bx in self.brilhos:
                    if by != y:
                        continue
                    if bx < len(margem_esq):
                        margem_esq[bx] = cor(AMARELO, brilho[bx % 3])
                    elif bx >= LA - len(margem_dir):
                        margem_dir[bx - (LA - len(margem_dir))] = cor(AMARELO, brilho[bx % 3])
            quadro.append("".join(margem_esq) + meio + "".join(margem_dir))
        quadro_c = caixa(quadro, LA, f"{idx + 1}/{len(PREMIOS)}", dupla=True)

        if secreta:
            total = sum(1 for q in PERSONAGENS if q["nome"] in self.personagens)
            nome_p = p["nome"] if conhecido else p["nome"].split(" ")[0] + " ???"
            ficha = [
                "", " " + cor(AMARELO + BOLD, "INSÍGNIA SECRETA"),
                " " + cor(CINZA, f"Personagem {self.pers_sel + 1} de {len(PERSONAGENS)}"), "",
                " " + cor((BRANCO if conhecido else CINZA) + BOLD, nome_p.upper()), "",
                f" Apanhada   {cor(BOLD, str(vezes))} {'vez' if vezes == 1 else 'vezes'}",
                f" Coleção    {cor(VERDE + BOLD, str(total))} de {len(PERSONAGENS)}",
                f" Pontos     {cor(VERDE + BOLD, str(pts))}",
                f" Raridade   {raridade(idx)}",
                "",
                " " + cor(BRANCO, "Cada insígnia secreta é uma") if conhecido
                else " " + cor(CINZA, "Ainda não apanhaste esta."),
                " " + cor(BRANCO, "personagem. Apanha-as todas!") if conhecido
                else " " + cor(CINZA, "Continua a jogar!"),
                "",
                " " + cor(AMARELO, "↑ ↓  ver as outras personagens" if UNICODE
                          else "W S  ver as outras personagens"),
            ]
        elif conhecido:
            ficha = [
                "", " " + cor(ARTE[idx].get("base") or c, BOLD + nome.upper()),
                " " + cor(CINZA, ARTE[idx]["matricula"]), "",
                f" Pontos     {cor(VERDE + BOLD, str(pts))}",
                f" Raridade   {raridade(idx)}",
                f" Na caixa   {cor(BOLD, str(tens))}",
                f" Na árvore  {cor(BOLD, str(pendurados))}",
                "",
            ] + [" " + cor(BRANCO, t) for t in ARTE[idx]["texto"]] + [""]
        else:
            ficha = ["", " " + cor(CINZA + BOLD, "???"), "",
                     " " + cor(CINZA, "Ainda não tens esta insígnia."),
                     " " + cor(CINZA, "Apanha-o na máquina de garra"),
                     " " + cor(CINZA, "para o veres em detalhe!"), "",
                     f" Raridade   {raridade(idx)}", ""]
        info = caixa(ficha, 38, "FICHA", c=VERDE_CURSO + BOLD) + [
            "",
            cor(CINZA, "  ← →    outra insígnia" if UNICODE else "  <- ->  outra insígnia"),
            cor(CINZA, f"  1-{len(PREMIOS)}    ir para uma insígnia"),
            cor(CINZA, "  I / Q  voltar à árvore"),
        ]
        linhas = [centrar(cor(BOLD + AMARELO, f"{G['estrela']}  INSPECIONAR INSÍGNIAS  {G['estrela']}"), LA + 45), ""]
        linhas += lado_a_lado(quadro_c, [""] + info, LA + 2, 3)
        linhas += ["", " " * ((LA + 2 - 2 * len(PREMIOS) - 3) // 2) + cor(BOLD, "◄ " if UNICODE else "< ")
                   + " ".join(simbolo(i) if i == idx else cor(CINZA, G["ponto"]) for i in range(len(PREMIOS)))
                   + cor(BOLD, " ►" if UNICODE else " >")]
        return linhas

    def desenhar(self):
        if self.a_inspecionar:
            return self.desenhar_inspecao()
        f = self.frame
        largura = CX * 2 + 1
        estrela_acesa = ESTRELA in self.enfeites.values()
        if estrela_acesa:
            ce = AMARELO + BOLD if (f // 6) % 2 else AMARELO
        else:
            ce = CINZA
        e = G["estrela"]
        arte = [
            " " * (CX - 2) + cor(ce, "\\ | /"),
            " " * (CX - 3) + cor(ce, f"-- {e} --"),
            " " * (CX - 2) + cor(ce, "/ | \\"),
            " " * CX + cor(VERDE + BOLD, "A" if not UNICODE else "▲"),
        ]
        for r, (h, grinalda) in enumerate(forma_arvore()):
            s = [" "] * largura
            s[CX - h - 1] = cor(VERDE + BOLD, "/")
            s[CX + h + 1] = cor(VERDE + BOLD, "\\")
            for c in range(CX - h, CX + h + 1):
                if grinalda:
                    if c % 3 == 0:
                        s[c] = cor(LUZES[(c + f // 5) % len(LUZES)] + BOLD, G["luz"])
                    else:
                        s[c] = cor(AMARELO, "~")
                elif (r, c) in self.enfeites:
                    s[c] = simbolo(self.enfeites[(r, c)])
                elif (r, c) in self.lugares:
                    s[c] = cor(CINZA, G["ponto"] if UNICODE else "o")
                else:
                    s[c] = cor(VERDE if (c * 7 + r * 3) % 11 == 0 else VERDE_ESC, "^")
                if (r, c) == self.cursor and (f // 4) % 2 == 0:
                    s[c] = INVERSO + s[c] + RESET
            arte.append("".join(s))
        t = G["tronco"]
        arte.append(" " * (CX - 2) + cor(CASTANHO, f"|{t * 3}|"))
        arte.append(" " * (CX - 2) + cor(CASTANHO, f"|{t * 3}|"))
        laco = cor(AMARELO + BOLD, "%")
        arte.append(" " * (CX - 12) + cor(MAGENTA, "[") + laco + cor(MAGENTA, "]")
                    + "  " + cor(TIJOLO, ".-----------.")
                    + "  " + cor(AZUL, "[") + laco + cor(AZUL, "]"))
        arte.append(" " * (CX - 13) + cor(BRANCO, "~" * 6) + " " + cor(TIJOLO, "\\_________/")
                    + " " + cor(BRANCO, "~" * 6))

        # painel com os enfeites que tens
        lista = []
        for i, (nome, *_r) in enumerate(PREMIOS):
            n = self.inventario.get(i, 0)
            qtd = f"x{n}" if n else "x0"
            texto = f" {i + 1}  {simbolo(i)} {nome:<16} {cor(BOLD if n else CINZA, qtd):<3} "
            if i == self.escolhido:
                texto = INVERSO + ANSI.sub("", texto) + RESET
            lista.append(texto)
        total = len(self.lugares)
        cheio = int(round(20 * len(self.enfeites) / total))
        barra = cor(VERDE + BOLD, G["cheio"] * cheio) + cor(CINZA, G["vazio"] * (20 - cheio))
        info = (caixa(lista, 29, "INSÍGNIAS", c=VERDE_CURSO + BOLD)
                + caixa([f" Pendurados {cor(BOLD, str(len(self.enfeites)))} de {total}", f" {barra}"],
                        29, "ÁRVORE")
                + ["",
                   cor(CINZA, "  Setas      escolher o lugar"),
                   cor(CINZA, f"  1-{len(PREMIOS)} / TAB  escolher a insígnia"),
                   cor(CINZA, "  ESPAÇO     pendurar"),
                   cor(CINZA, "  X          tirar"),
                   cor(CINZA, "  I          inspecionar"),
                   cor(CINZA, "  Q          guardar e ir ao menu")])
        if not estrela_acesa:
            info += ["", cor(AMARELO, f"  {e} Pendura a insígnia secreta"),
                     cor(AMARELO, "    para acender o topo!")]

        corpo = []
        for i, a in enumerate(arte):
            corpo.append(self.neve.faixa(i, 0) + a + " " * (largura - visivel(a)) + self.neve.faixa(i, 1))
        titulo = (cor(BOLD + TIJOLO, f"{e}  A ÁRVORE DE NATAL DE ") + cor(BOLD + VERDE_CURSO, "INFORMÁTICA")
                  + cor(BOLD + TIJOLO, f"  {e}"))
        linhas = [centrar(titulo, 9 + largura + 9 + 33), ""]
        linhas += lado_a_lado(corpo, [""] * 3 + info, 9 + largura + 9, 2)
        lm = 9 + largura + 9 + 2 + 31 - 2
        linhas += caixa([" " + self.mensagem[:lm - 2]], lm, c=CINZA)
        return linhas


# ----------------------------------------------------------------------------
# Ecrã do nome e menu com a leaderboard
# ----------------------------------------------------------------------------
def cabecalho(frame, com_lema=False):
    """O título grande, com as cores a mudar."""
    linhas = []
    for i, l in enumerate(BANNER):
        c = [TIJOLO, VERDE_CURSO][(i + frame // 8) % 2] + BOLD
        linhas.append(cor(c, l))
    luzes = "".join(cor(LUZES[(i + frame // 4) % len(LUZES)] + BOLD, G["luz"]) if i % 2 == 0
                    else cor(VERDE_ESC, "~") for i in range(len(BANNER[0])))
    e = G["estrela"]
    lema = (cor(AMARELO + BOLD, e) + "  " + cor(TIJOLO + BOLD, "Um curso, uma família: ")
            + cor(VERDE_CURSO + BOLD, "Informática") + "  " + cor(AMARELO + BOLD, e))
    natal = cor(BRANCO_CRU, "~ Edição de Natal ~")
    W = len(BANNER[0])
    extra = [centrar(lema, W), centrar(natal, W)] if com_lema else [centrar(natal, W)]
    return [luzes] + linhas + [luzes] + extra


def centrar(texto, largura):
    espaco = max(0, largura - visivel(texto))
    return " " * (espaco // 2) + texto


class PedirNome:
    def __init__(self):
        self.nome = ""
        self.frame = 0

    def atualizar(self, teclas):
        self.frame += 1
        for t in teclas:
            if t == "enter":
                self.nome = self.nome.strip() or "Jogador"
                return False
            if t == "apagar":
                self.nome = self.nome[:-1]
            elif len(t) == 1 and t.isprintable() and len(self.nome) < 16:
                self.nome += t
        return True

    def desenhar(self):
        W = len(BANNER[0])
        cursor = cor(AMARELO + BOLD, "_") if (self.frame // 6) % 2 else " "
        prompt = cor(VERDE_CURSO + BOLD, "login") + cor(BRANCO, ": ")
        caixa_nome = caixa(["", cor(CINZA, "  Bem-vindo ao Salgado!"), "",
                            "  " + prompt + cor(BRANCO + BOLD, self.nome) + cursor, ""], 38,
                           "faina@informatica", dupla=True)
        e = G["estrela"]
        arvorezinha = [cor(AMARELO + BOLD, e), cor(VERDE + BOLD, "/") + simbolo(0) + cor(VERDE + BOLD, "\\"),
                       cor(VERDE + BOLD, "/") + cor(VERDE_ESC, "^") + simbolo(3) + cor(VERDE_ESC, "^") + cor(VERDE + BOLD, "\\"),
                       cor(VERDE + BOLD, "/") + simbolo(2) + cor(VERDE_ESC, "^^^") + simbolo(1) + cor(VERDE + BOLD, "\\"),
                       cor(CASTANHO, "|" + G["tronco"] + "|")]
        linhas = cabecalho(self.frame, com_lema=True) + [""]
        for a in arvorezinha:
            linhas.append(" " * (W // 2 - visivel(a) // 2) + a)
        linhas.append("")
        linhas += [centrar(c, W) for c in caixa_nome]
        linhas += ["", centrar(cor(CINZA, "Escreve o teu nome e carrega em ENTER"), W), ""]
        linhas += ria(self.frame, W)
        return linhas


class Menu:
    OPCOES = [("j", "Jogar outra vez"), ("a", "Decorar a árvore"),
              ("n", "Mudar de jogador"), ("s", "Sair")]

    def __init__(self, nome, placar, ultimo):
        self.nome, self.placar, self.ultimo = nome, placar, ultimo
        self.frame = 0
        self.sel = 0
        self.escolha = None

    def atualizar(self, teclas):
        self.frame += 1
        for t in teclas:
            if t == "cima":
                self.sel = (self.sel - 1) % len(self.OPCOES)
            elif t == "baixo":
                self.sel = (self.sel + 1) % len(self.OPCOES)
            elif t in ("enter", " "):
                self.escolha = self.OPCOES[self.sel][0]
            elif t in [o[0] for o in self.OPCOES]:
                self.escolha = t
            elif t in ("q", "\x1b"):
                self.escolha = "s"
        return self.escolha is None

    def desenhar(self):
        W = len(BANNER[0])
        ordem = sorted(self.placar, key=lambda e: (-e["bolas"], -e["pontos"], e.get("ts", 0)))
        medalhas = [AMARELO, BRANCO, CASTANHO]
        tabela = [cor(BOLD, "  #   Jogador" + " " * 9 + "Insígnias  Pontos  Data"),
                  cor(CINZA, "  " + G["h"] * 50)]
        for i, e in enumerate(ordem[:8]):
            c = medalhas[i] + BOLD if i < 3 else BRANCO
            pos = (G["estrela"] if i == 0 else str(i + 1))
            linha = f"  {pos:<2}  {e['nome'][:15]:<15} {e['bolas']:>9}  {e['pontos']:>6}  {e.get('data', '')}"
            if e is self.ultimo:
                linha = cor(c, linha) + cor(VERDE + BOLD, " ◄" if UNICODE else " <")
            else:
                linha = cor(c, linha)
            tabela.append(linha)
        if not self.placar:
            tabela.append(cor(CINZA, "  Ainda não há jogos."))
        tabela.append("")
        quadro = caixa(tabela, 54, "LEADERBOARD", dupla=True)

        opcoes = []
        for i, (tecla, texto) in enumerate(self.OPCOES):
            item = f"  [{tecla.upper()}]  {texto:<18}"
            if i == self.sel:
                opcoes.append(INVERSO + AMARELO + BOLD + item + RESET)
            else:
                opcoes.append(cor(BRANCO, item))
        menu = caixa(opcoes, 26, "MENU", c=VERDE_CURSO + BOLD)

        linhas = cabecalho(self.frame) + ["", centrar(cor(BOLD, f"Olá, {self.nome}!"), W), ""]
        esq = (W - 56) // 2
        linhas += [" " * esq + t for t in quadro]
        linhas.append("")
        linhas += [centrar(m, W) for m in menu]
        linhas += ["", centrar(cor(CINZA, "Setas + ENTER, ou carrega na letra"), W), ""]
        linhas += ria(self.frame, W)
        return linhas


# ----------------------------------------------------------------------------
# Programa
# ----------------------------------------------------------------------------
def ciclo(teclado, ecra, atualizar, desenhar, cru=False):
    """Corre até atualizar() devolver False."""
    sys.stdout.write("\x1b[2J")
    ecra.ultimo_tamanho = None
    while True:
        teclas = teclado.teclas()
        if not cru:
            teclas = [t.lower() for t in teclas]
        if atualizar(teclas) is False:
            return
        ecra.mostrar(desenhar())
        time.sleep(FPS)


def pedir_nome(teclado, ecra):
    pedido = PedirNome()
    ciclo(teclado, ecra, pedido.atualizar, pedido.desenhar, cru=True)
    return pedido.nome


def jogar(so_arvore=False):
    if os.name == "nt":
        os.system("")  # ativa as cores ANSI no terminal do Windows
    aumentar_janela()
    ecra = Ecra()
    sys.stdout.write("\x1b[?25l")  # esconde o cursor
    arvore = None
    placar = carregar_leaderboard()   # leaderboard guardada em leaderboard.json
    ultimo = None
    try:
        with Teclado() as teclado:
            nome = pedir_nome(teclado, ecra)
            proximo = "a" if so_arvore else "j"
            while proximo != "s":
                novos = {}
                novas_pers = []
                if proximo == "j":
                    jogo = Jogo(nome)

                    def passo(t):
                        jogo.atualizar(t)
                        return jogo.estado != "fim"
                    ciclo(teclado, ecra, passo, jogo.desenhar)
                    recorde = bool(placar) and jogo.bolas > max(e["bolas"] for e in placar)
                    ultimo = {"nome": nome, "bolas": jogo.bolas, "pontos": jogo.pontos,
                              "data": time.strftime("%d/%m %H:%M"), "ts": time.time()}
                    placar.append(ultimo)
                    guardar_leaderboard(placar)
                    ciclo(teclado, ecra, lambda t: "enter" not in t,
                          lambda: jogo.ecra_final(recorde))
                    novos = jogo.colecao
                    novas_pers = jogo.personagens
                if proximo in ("j", "a"):
                    arvore = Arvore(novos, novas_pers)
                    arvore.guardar()
                    ciclo(teclado, ecra, arvore.atualizar, arvore.desenhar)
                    arvore.guardar()
                elif proximo == "n":
                    nome = pedir_nome(teclado, ecra)
                menu = Menu(nome, placar, ultimo)
                ciclo(teclado, ecra, menu.atualizar, menu.desenhar)
                proximo = menu.escolha
    except KeyboardInterrupt:
        pass
    finally:
        if arvore is not None:
            arvore.guardar()
        sys.stdout.write(RESET + "\x1b[?25h\x1b[2J\x1b[H")
    print(cor(BOLD + TIJOLO, "Feliz Natal! ") + "A tua árvore ficou guardada em arvore_natal.json.")


if __name__ == "__main__":
    if "--nova-janela" in sys.argv:
        from abrir_terminal import abrir_terminal
        pasta = os.path.dirname(os.path.abspath(__file__))
        python = sys.executable
        if " " in python:
            python = f'"{python}"'
        extra = " --arvore" if "--arvore" in sys.argv else ""
        abrir_terminal(f"{python} garra_natal.py{extra}", pasta=pasta,
                       titulo="Garra da Faina - Informatica",
                       colunas=JANELA[0], linhas=JANELA[1])
    else:
        jogar(so_arvore="--arvore" in sys.argv)
