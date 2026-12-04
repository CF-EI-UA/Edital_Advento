# 🎄 Git Push de Natal — RPG de Engenharia Informática

Um RPG retro de terminal feito **100% em Python puro** (zero dependências externas!), inspirado na Faina de Engenharia Informática da Universidade de Aveiro, em espírito natalício e em memes de programação.

Atravessa a hierarquia completa da Comissão de Faina:

> **Moços/Moça** (`Moço Xuta`, `Moça Neiis`, `Moço Cálix`) → **Marnotos/Salineira** (`Marnoto Sid`, `Salineira Mariana`, `Marnoto Barreira`) → **Mestres** (`Mestre Rita`, `Mestre Varela`, `Mestre Machado`, `Mestre Panças` e o Mestre de Curso, `Mestre Roldão`)

---

## Como jogar

Não precisas de instalar nenhuma biblioteca externa! Basta ter Python 3 e correr:

```bash
python3 main.py
```

Para jogar com texto instantâneo (sem efeito máquina de escrever):

```bash
python3 main.py --fast
```

*(Também podes alternar a velocidade diretamente no menu principal.)*

---

## O que inclui o jogo

- **Escolha de Lodo ou Lama** com diálogos adaptados.
- **3 Perfis de Engenharia Informática** (*Vibe Coder das 3h da Manhã*, *Espírito da Faina* e *Tanque dos Loops Infinitos*).
- **Sistema de Flexões (`Fn`):** más escolhas e erros acumulam dívida (`F0` = 1 flexão, `F4` = 5 flexões...). Ao atingir **`F9`** (10 flexões), tens mesmo de pagar de `F0` até `F9`!
- **Combate por turnos** com ataques temáticos, defesa `try...except`, itens (*Café da Máquina do DETI*, *Bolo-Rei*, *Sticker da Taça UA — Ultratuxes*, *Prompt de Emergência do Claude*) e *easter eggs*.
- **Escolhas imprevisíveis e 5 finais distintos** para desbloquear.

---

## Estrutura do Projeto

- `main.py` — Menu principal e loop do jogo
- `ui.py` — Cores ANSI, blocos de diálogo, barras de progresso e menus
- `art.py` — Arte ASCII natalícia, da Taça UA e dos encontros
- `player.py` — Perfil do Lodo/Lama, inventário, atributos e dívida `Fn`
- `combat.py` — Motor de combate por turnos
- `acts.py` — Os 4 Atos, encontros com os 11 Trajados, pagamento `Fn` e os 5 finais

---

**Um curso, uma família, Informática!** 🎄
