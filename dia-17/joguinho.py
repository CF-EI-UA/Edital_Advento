"""
Apanha as Prendas - Advento da Faina 2026 (tkinter + ranking online)

Setas <- -> (ou A/D) movem o Pai Natal. ENTER começa/repete. ESC sai.
- Prendas coloridas: +1 ponto.
- Presentes pretos: tiram uma vida.
- Prendas que caem ao chão não custam nada.

RANKING ONLINE: cola em URL_RANKING o endereço da tua Firebase Realtime
Database (ver instruções no README). Se ficar vazio, ou se não houver
internet, o jogo usa um ranking local (ranking_local.json).

Executar: python apanha_as_prendas_online.py
"""
import json
import math
import os
import random
import threading
import tkinter as tk
import urllib.parse
import urllib.request
from fractions import Fraction
from tkinter import simpledialog

# ---------- CONFIGURAÇÃO ----------
URL_RANKING = "https://ranking-e81de-default-rtdb.europe-west1.firebasedatabase.app"  # ex.: "https://o-teu-projeto-default-rtdb.europe-west1.firebasedatabase.app"
FICHEIRO_LOCAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ranking_local.json")
TOP = 10
# ----------------------------------

LARGURA, ALTURA = 480, 640
CHAO = ALTURA - 20
VIDAS_INICIAIS = 3
MS = 16

CREME = "#fff7e8"
VERMELHO = "#e03a3e"
OURO = "#ffc94d"
CORES = ["#e03a3e", "#2f9e62", "#3a7be0", "#b957e0"]  # prendas normais (o amarelo é especial)

ESCALA = None             # tamanho da janela: None = automático (cabe no ecrã); ou ex.: 1.5

PRENDAS_POR_VIDA = 3      # prendas normais que caem ao chão para perder 1 vida
PROB_AMARELO = 0.025       # probabilidade de uma prenda ser amarela (colecionável)

# ----- colecionáveis (11 fotografias) -----
# Para cada um, coloca a imagem em  colecionaveis/<id>.png  (PNG ou GIF).
# Muda aqui os nomes quando souberes o que são.
COLECIONAVEIS = [{"id": i, "nome": f"Colecionável {i}"} for i in range(1, 12)]
PASTA_FOTOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "colecionaveis")
FICHEIRO_COLECAO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "colecionaveis.json")


class Ranking:
    """Guarda a melhor pontuação de cada jogador (online ou em ficheiro local)."""

    @staticmethod
    def limpar_nome(nome):
        nome = "".join(c for c in nome if c.isalnum() or c in " _-").strip()[:16]
        return nome or "Anonimo"

    def _pedido(self, metodo, caminho, dados=None):
        url = URL_RANKING.rstrip("/") + "/" + caminho + ".json"
        corpo = json.dumps(dados).encode() if dados is not None else None
        req = urllib.request.Request(url, data=corpo, method=metodo,
                                     headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=6) as r:
            return json.loads(r.read().decode())

    def _ler_local(self):
        try:
            with open(FICHEIRO_LOCAL, encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError):
            return {}

    def enviar(self, nome, pontos):
        chave = self.limpar_nome(nome)
        if URL_RANKING:
            atual = self._pedido("GET", "scores/" + urllib.parse.quote(chave))
            if not atual or pontos > atual.get("pontos", 0):
                self._pedido("PUT", "scores/" + urllib.parse.quote(chave),
                             {"nome": chave, "pontos": pontos})
        else:
            dados = self._ler_local()
            if pontos > dados.get(chave, {}).get("pontos", 0):
                dados[chave] = {"nome": chave, "pontos": pontos}
                with open(FICHEIRO_LOCAL, "w", encoding="utf-8") as f:
                    json.dump(dados, f)

    def obter(self):
        dados = self._pedido("GET", "scores") if URL_RANKING else self._ler_local()
        linhas = [(v.get("nome", "?"), int(v.get("pontos", 0)))
                  for v in (dados or {}).values() if isinstance(v, dict)]
        linhas.sort(key=lambda t: t[1], reverse=True)
        return linhas[:TOP]


class Tela(tk.Canvas):
    """Canvas que aumenta o tamanho dos textos; as coordenadas são escaladas no fim de cada frame."""

    def __init__(self, *a, escala=1.0, **kw):
        super().__init__(*a, **kw)
        self.escala = escala

    def create_text(self, *a, **kw):
        if "font" in kw:
            f = list(kw["font"])
            f[1] = max(1, round(f[1] * self.escala))
            kw["font"] = tuple(f)
        if "width" in kw:
            kw["width"] = kw["width"] * self.escala
        return super().create_text(*a, **kw)


class Jogo:
    def __init__(self, raiz):
        self.raiz = raiz
        raiz.title("Apanha as Prendas")
        raiz.resizable(False, False)
        if ESCALA:
            self.esc = ESCALA
        else:  # automático: o maior tamanho que cabe no ecrã (entre 1x e 1.6x)
            self.esc = min(1.6, max(1.0, (raiz.winfo_screenheight() - 140) / ALTURA))
        self.c = Tela(raiz, escala=self.esc, width=int(LARGURA * self.esc),
                      height=int(ALTURA * self.esc), bg="#12204a", highlightthickness=0)
        self.c.pack()
        self.teclas = set()
        raiz.bind("<KeyPress>", self.tecla_premida)
        raiz.bind("<KeyRelease>", lambda e: self.teclas.discard(e.keysym.lower()))
        raiz.bind("<Return>", self.comecar)
        raiz.bind("<space>", self.comecar)
        raiz.bind("<Escape>", self.escape)
        self.neve = [[random.uniform(0, LARGURA), random.uniform(0, ALTURA),
                      random.randint(1, 3), random.uniform(1, 3)] for _ in range(60)]

        raiz.update()
        nome = simpledialog.askstring("Apanha as Prendas", "Como te chamas?", parent=raiz)
        self.nome = Ranking.limpar_nome(nome or "")

        self.rk = Ranking()
        self.ranking = []
        self.rede = "A carregar ranking..."
        self.fotos = {}  # cache das imagens (o tkinter precisa de as manter referenciadas)
        self.aviso = ["", 0.0]
        self.colecao = self.carregar_colecao()
        self.estado = "menu"
        self.estado_antes = "menu"
        self.reiniciar()
        self.sincronizar()
        self.ciclo()

    # ---------- teclas ----------
    def tecla_premida(self, e):
        k = e.keysym.lower()
        self.teclas.add(k)
        if k == "c":
            if self.estado in ("menu", "fim"):
                self.estado_antes = self.estado
                self.estado = "colecao"
            elif self.estado == "colecao":
                self.estado = self.estado_antes

    def escape(self, _=None):
        if self.estado == "colecao":
            self.estado = self.estado_antes
        else:
            self.raiz.destroy()

    # ---------- colecionáveis (guardados por jogador em colecionaveis.json) ----------
    def carregar_colecao(self):
        try:
            with open(FICHEIRO_COLECAO, encoding="utf-8") as f:
                dados = json.load(f)
        except (OSError, ValueError):
            return set()
        if isinstance(dados, dict):  # formato antigo (por nome): junta tudo
            dados = [i for lista in dados.values() for i in lista]
        return {i for i in dados if isinstance(i, int)}

    def guardar_colecao(self):
        try:
            with open(FICHEIRO_COLECAO, "w", encoding="utf-8") as f:
                json.dump(sorted(self.colecao), f)
        except OSError:
            self.aviso = ["Não foi possível guardar os colecionáveis", 3.0]

    def desbloquear(self):
        em_falta = [c for c in COLECIONAVEIS if c["id"] not in self.colecao]
        if not em_falta:
            return
        c = random.choice(em_falta)
        self.colecao.add(c["id"])
        self.guardar_colecao()
        self.aviso = [f"Novo colecionável: {c['nome']}!", 3.0]

    def foto(self, id_):
        """Devolve a imagem do colecionável (reduzida para caber na caixa) ou None."""
        if id_ not in self.fotos:
            img = None
            for ext in (".png", ".gif"):
                caminho = os.path.join(PASTA_FOTOS, f"{id_}{ext}")
                if os.path.exists(caminho):
                    try:
                        img = tk.PhotoImage(file=caminho)
                        f = Fraction(92 * self.esc / max(img.width(), img.height()))
                        f = f.limit_denominator(8)
                        img = img.zoom(f.numerator).subsample(f.denominator)
                    except tk.TclError:
                        img = None
                    break
            self.fotos[id_] = img
        return self.fotos[id_]

    # ---------- ranking (em segundo plano para não bloquear o jogo) ----------
    def sincronizar(self, pontos=None):
        def tarefa():
            try:
                if pontos:
                    self.rk.enviar(self.nome, pontos)
                self.ranking = self.rk.obter()
                self.rede = "Ranking online" if URL_RANKING else "Ranking local (sem URL configurado)"
            except Exception:
                self.rede = "Sem ligação ao ranking online"
        self.rede = "A carregar ranking..."
        threading.Thread(target=tarefa, daemon=True).start()

    # ---------- lógica ----------
    def reiniciar(self):
        self.x = LARGURA / 2
        self.dir = 1
        self.itens = []
        self.pops = []
        self.pontos = 0
        self.vidas = VIDAS_INICIAIS
        self.chao = 0  # prendas normais caídas ao chão (3 = perde 1 vida)
        self.tempo = 0.0
        self.spawn = 0.0

    def comecar(self, _=None):
        if self.estado in ("menu", "fim"):
            self.reiniciar()
            self.estado = "jogo"

    def atualizar(self, dt):
        for f in self.neve:
            f[1] += f[3]
            if f[1] > ALTURA:
                f[0], f[1] = random.uniform(0, LARGURA), -4
        if self.estado != "jogo":
            return

        vel = 900 
        if "left" in self.teclas or "a" in self.teclas:
            self.x -= vel * dt
            self.dir = -1
        if "right" in self.teclas or "d" in self.teclas:
            self.x += vel * dt
            self.dir = 1
        self.x = max(34, min(LARGURA - 34, self.x))

        self.tempo += dt
        self.spawn -= dt
        if self.spawn <= 0:
            self.spawn = max(0.15, 1.0 - self.tempo / 80)
            # probabilidade de presente preto: 8% no início, sobe até 40%
            preto = random.random() < min(0.4, 0.08 + self.tempo / 150)
            # amarela (colecionável): só aparece enquanto faltarem colecionáveis
            amarela = (not preto and len(self.colecao) < len(COLECIONAVEIS)
                       and random.random() < PROB_AMARELO)
            self.itens.append({
                "x": random.randint(30, LARGURA - 30), "y": -30.0,
                "t": random.randint(30, 40),
                # velocidade de queda: sobe 10 px/s a cada segundo de jogo
                "v": (200 + self.tempo * 10) * random.uniform(1.01, 1.3),
                "preto": preto, "amarela": amarela,
                "cor": OURO if amarela else random.choice(CORES),
            })

        topo = CHAO - 60
        for it in self.itens[:]:
            it["y"] += it["v"] * dt
            if topo < it["y"] < CHAO - 10 and abs(it["x"] - self.x) < 38:
                self.itens.remove(it)
                if it["preto"]:
                    self.vidas -= 1
                    self.pops.append([it["x"], topo, 1.0, "-1 vida"])
                else:
                    self.pontos += 1
                    self.pops.append([it["x"], topo, 1.0, "+1"])
                    if it["amarela"]:
                        self.desbloquear()
            elif it["y"] > ALTURA + 30:
                self.itens.remove(it)
                # só as prendas normais contam (pretas e amarelas não)
                if not it["preto"] and not it["amarela"]:
                    self.chao += 1
                    if self.chao >= PRENDAS_POR_VIDA:
                        self.chao = 0
                        self.vidas -= 1
                        self.pops.append([it["x"], ALTURA - 40, 1.0, "-1 vida"])
        if self.aviso[1] > 0:
            self.aviso[1] -= dt
        for p in self.pops[:]:
            p[1] -= 30 * dt
            p[2] -= 1.5 * dt
            if p[2] <= 0:
                self.pops.remove(p)
        if self.vidas <= 0:
            self.estado = "fim"
            self.sincronizar(self.pontos)

    # ---------- desenho ----------
    def prenda(self, it):
        x, y, s, c = it["x"], it["y"], it["t"], self.c
        if it["preto"]:
            c.create_rectangle(x - s / 2, y - s / 2, x + s / 2, y + s / 2,
                               fill="#050505", outline="#9aa3b5", width=2)
            laco = "#5b5b66"
        elif it["amarela"]:
            c.create_rectangle(x - s / 2, y - s / 2, x + s / 2, y + s / 2,
                               fill=OURO, outline="white", width=2)
            laco = VERMELHO
        else:
            c.create_rectangle(x - s / 2, y - s / 2, x + s / 2, y + s / 2, fill=it["cor"], width=0)
            laco = CREME
        c.create_rectangle(x - s / 10, y - s / 2, x + s / 10, y + s / 2, fill=laco, width=0)
        c.create_rectangle(x - s / 2, y - s / 10, x + s / 2, y + s / 10, fill=laco, width=0)
        for dx in (-s / 6, s / 6):
            c.create_oval(x + dx - s / 6, y - s / 2 - s / 6, x + dx + s / 6, y - s / 2 + s / 6,
                          fill=laco, width=0)

    def pai_natal(self):
        c, x, y, d = self.c, self.x, CHAO, self.dir
        c.create_rectangle(x - 26, y - 52, x + 26, y - 6, fill=VERMELHO, width=0)
        c.create_rectangle(x - 26, y - 22, x + 26, y - 15, fill=CREME, width=0)
        c.create_rectangle(x - 26, y - 34, x + 26, y - 27, fill="#222", width=0)
        c.create_rectangle(x - 6, y - 35, x + 6, y - 26, fill=OURO, width=0)
        c.create_oval(x - 16, y - 82, x + 16, y - 50, fill="#f4c9a0", width=0)
        c.create_arc(x - 13, y - 71, x + 13, y - 45, start=180, extent=180, fill=CREME, width=0)
        c.create_polygon(x - 17, y - 72, x, y - 102, x + 17, y - 72, fill=VERMELHO)
        c.create_rectangle(x - 18, y - 76, x + 18, y - 68, fill=CREME, width=0)
        c.create_oval(x - 5, y - 107, x + 5, y - 97, fill=CREME, width=0)
        c.create_rectangle(x - 6 + d * 3, y - 70, x - 3 + d * 3, y - 67, fill="#222", width=0)
        c.create_rectangle(x + 3 + d * 3, y - 70, x + 6 + d * 3, y - 67, fill="#222", width=0)
        c.create_rectangle(x - 24, y - 6, x - 6, y, fill="#222", width=0)
        c.create_rectangle(x + 6, y - 6, x + 24, y, fill="#222", width=0)

    def texto(self, t, y, tam=14, cor=CREME, bold=False):
        self.c.create_text(LARGURA // 2, y, text=t, fill=cor,
                           font=("Arial", tam, "bold" if bold else "normal"))

    def desenhar_ranking(self):
        self.texto("Top " + str(TOP), 200, 16, OURO, True)
        for i, (nome, pts) in enumerate(self.ranking):
            cor = OURO if nome == self.nome else CREME
            y = 228 + i * 22
            self.c.create_text(130, y, anchor="w", text=f"{i + 1}. {nome}", fill=cor, font=("Arial", 13))
            self.c.create_text(350, y, anchor="e", text=str(pts), fill=cor, font=("Arial", 13, "bold"))
        self.texto(self.rede, 470, 10, "#9aa3b5")

    def desenhar_colecao(self):
        c = self.c
        c.create_rectangle(0, 0, LARGURA, ALTURA, fill="#0a122c", stipple="gray75", width=0)
        self.texto(f"Colecionáveis {len(self.colecao)}/{len(COLECIONAVEIS)}", 55, 26, OURO, True)
        lado, folga, colunas = 100, 12, 4
        x0 = (LARGURA - (colunas * lado + (colunas - 1) * folga)) // 2
        for i, item in enumerate(COLECIONAVEIS):
            x = x0 + (i % colunas) * (lado + folga)
            y = 110 + (i // colunas) * (lado + 34)
            if item["id"] in self.colecao:
                c.create_rectangle(x, y, x + lado, y + lado, fill="#1d2f63", outline=OURO, width=2)
                img = self.foto(item["id"])
                if img:
                    c.create_image(x + lado // 2, y + lado // 2, image=img)
                else:
                    c.create_text(x + lado // 2, y + lado // 2, text=f"#{item['id']}",
                                  fill=OURO, font=("Arial", 22, "bold"))
                c.create_text(x + lado // 2, y + lado + 14, text=item["nome"],
                              fill=CREME, font=("Arial", 9), width=lado)
            else:
                c.create_rectangle(x, y, x + lado, y + lado, fill="#0f1b3d", outline="#3a4a7a", width=2)
                c.create_text(x + lado // 2, y + lado // 2, text="?", fill="#3a4a7a",
                              font=("Arial", 30, "bold"))
        self.texto("Apanha as prendas amarelas para desbloquear", 520, 12, "#9aa3b5")
        self.texto("C ou ESC para voltar", 560, 14)

    def desenhar(self):
        c = self.c
        c.delete("all")
        for f in self.neve:
            c.create_oval(f[0], f[1], f[0] + f[2], f[1] + f[2], fill="white", width=0)
        c.create_rectangle(0, CHAO, LARGURA, ALTURA, fill="#eef4ff", width=0)
        for it in self.itens:
            self.prenda(it)
        self.pai_natal()
        c.create_text(14, 10, anchor="nw", text=f"Prendas: {self.pontos}", fill=CREME,
                      font=("Arial", 16, "bold"))
        viv = c.create_text(LARGURA - 14, 10, anchor="ne", text="♥ " * max(self.vidas, 0),
                            fill=VERMELHO, font=("Arial", 16, "bold"))
        esq = c.bbox(viv)[0] if c.bbox(viv) else LARGURA - 14
        c.create_text(esq - 12, 12, anchor="ne", text=f"{self.chao}/{PRENDAS_POR_VIDA}",
                      fill=OURO if self.chao < PRENDAS_POR_VIDA - 1 else VERMELHO,
                      font=("Arial", 14, "bold"))
        for x, y, t, txt in self.pops:
            c.create_text(x, y, text=txt, fill=OURO, font=("Arial", 14, "bold"))
        if self.aviso[1] > 0:
            self.texto(self.aviso[0], 60, 16, OURO, True)

        if self.estado == "colecao":
            self.desenhar_colecao()
        elif self.estado != "jogo":
            c.create_rectangle(0, 0, LARGURA, ALTURA, fill="#0a122c", stipple="gray75", width=0)
            if self.estado == "menu":
                self.texto("Ho ho ho!", 80, 34, OURO, True)
                self.texto(f"Olá, {self.nome}! Move o Pai Natal com as setas ← →", 130)
                self.texto("Apanha as prendas coloridas.", 152)
                self.texto("Cuidado com os presentes pretos: tiram uma vida!", 174)
            else:
                self.texto("Fim de jogo", 80, 34, OURO, True)
                self.texto(f"Apanhaste {self.pontos} prenda(s)", 135, 18, CREME, True)
            self.desenhar_ranking()
            self.texto(f"C - Colecionáveis ({len(self.colecao)}/{len(COLECIONAVEIS)})", 495, 14, OURO, True)
            self.texto("Prime ENTER para jogar", 530, 18, VERMELHO, True)
            self.texto("ESC para sair", 565)
        c.scale("all", 0, 0, self.esc, self.esc)

    def ciclo(self):
        self.atualizar(MS / 1000)
        self.desenhar()
        self.raiz.after(MS, self.ciclo)


if __name__ == "__main__":
    raiz = tk.Tk()
    Jogo(raiz)
    raiz.mainloop()