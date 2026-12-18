# Abrir terminal

Pequeno projeto em Python que abre uma nova janela de terminal, opcionalmente
a correr um comando. Só usa a biblioteca padrão (Python 3.8+).

## Como usar

```
python abrir_terminal.py                                  # abre um terminal vazio
python abrir_terminal.py -c "python --version"            # corre um comando
python abrir_terminal.py -s powershell -c "Get-Date"      # PowerShell (Windows)
python abrir_terminal.py -p "C:\Users" -t "Minha janela"  # pasta e título
python abrir_terminal.py --tamanho 100x30                 # tamanho da janela
```

Ou a partir de outro script:

```python
from abrir_terminal import abrir_terminal
abrir_terminal("echo Olá!")
```

A janela fica aberta depois de o comando terminar.

## Sistemas suportados

- **Windows:** cmd (por omissão) ou PowerShell
- **macOS:** app Terminal
- **Linux:** gnome-terminal, konsole, xfce4-terminal, x-terminal-emulator ou xterm

## Minijogo: Garra da Faina (edição de Natal)

Tema de Faina Académica e do curso de Engenharia Informática, com as cores tijolo e
verde e o lema do curso no ecrã inicial. Tem o moliceiro a navegar na
ria, montes de sal das salinas e um login à terminal.

```
python garra_natal.py               # joga neste terminal
python garra_natal.py --nova-janela # abre o jogo numa janela de terminal nova
python garra_natal.py --arvore      # vai direto à árvore de Natal
python garra_natal.py --ascii       # só caracteres simples (consolas antigas)
```

No Windows Terminal, macOS e Linux o jogo usa molduras e símbolos Unicode
(● ★ ╔═╗). Na consola antiga do Windows usa automaticamente só ASCII.

**0. Nome.** Ao abrir, o jogo pede o teu nome.

**1. Máquina de garra.** Tens 90 segundos para apanhar o maior número de bolas.
Move a garra com as setas (ou A/D) e larga com ESPAÇO. Os prémios podem cair a
meio do caminho. Q termina o jogo mais cedo.

**Combo:** cada insígnia apanhada em tentativas seguidas aumenta o combo e
multiplica os pontos: x1, x1.5, x2, x2.5, até x3. Uma tentativa falhada volta
a pôr o combo a zero.

As insígnias são as das matrículas do Código de Faina:

| Símbolo | Insígnia               | Matrícula                    | Pontos |
|---------|------------------------|------------------------------|--------|
| &       | Nó de Azelha (tijolo e verde, Eng. Informática) | 1.ª · Moliço | 10 |
| ◎ / @   | Coxim verde            | 2.ª · Junco / Caniça         | 15     |
| ◎ / @   | Coxim castanho         | 3.ª · Moço / Moça            | 25     |
| ◎ / @   | Coxim branco cru       | 4.ª · Marnoto / Salineira    | 40     |
| ▦ / #   | Rede de Mestre         | 5.ª · Mestre                 | 80     |
| ★ / $   | Insígnia secreta       | aparece só às vezes (~1 em 3 máquinas) | 200 |

**Insígnia secreta colecionável:** cada insígnia secreta é uma de 11 personagens
(Mestres, Marnotos, Salineira, Moços e Moça), escolhida ao calhas. Os retratos
estão em `personagens.py` (convertidos das artes em pixel art para blocos de cor).
Na árvore, carrega em I, vai à insígnia secreta e usa ↑ ↓ para ver a coleção:
as que ainda não apanhaste aparecem como sombra. A coleção fica guardada em
`arvore_natal.json`.

**2. Árvore de Natal.** No fim do jogo (ou com Q), os enfeites que ganhaste vão
para a árvore. Escolhe o lugar com as setas, o enfeite com 1-7 ou TAB, pendura com
ESPAÇO e tira com X. Com I abres o ecrã de inspeção, com a arte de cada enfeite
em detalhe. Quando apanhas a insígnia secreta ouves um beep. Pendura-a para acender a estrela do topo.
A árvore fica guardada em `arvore_natal.json`, por isso cada jogo novo traz mais
enfeites para a mesma árvore.

**3. Menu.** Quando sais da árvore (Q), a árvore fica guardada e vais para o menu,
com a leaderboard (guardada em `leaderboard.json`, por isso fica de uma vez para a outra). Daí podes jogar
outra vez, voltar à árvore, mudar de jogador ou sair.
