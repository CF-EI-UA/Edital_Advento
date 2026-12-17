# 🎁 Apanha as Prendas

Prenda do **Advento da Faina 2026**: um jogo em que o Pai Natal apanha as prendas que caem do céu. Foge dos presentes pretos, coleciona fotografias e tenta chegar ao topo do ranking!

## Como jogar

```
python joguinho.py
```

Só precisa de **Python 3** com `tkinter` (já vem incluído no Windows e no macOS). Não é preciso instalar mais nada.

| Tecla | Ação |
|---|---|
| ← → (ou A / D) | Mover o Pai Natal |
| ENTER (ou espaço) | Começar / jogar outra vez |
| C | Abrir ou fechar os colecionáveis (no menu e no fim de jogo) |
| ESC | Voltar atrás / sair |

Ao abrir, o jogo pergunta o teu nome. É com ele que apareces no ranking.

## Regras

- 🎁 **Prendas coloridas:** +1 ponto.
- ⬛ **Presentes pretos:** tiram uma vida. Tens 3 vidas.
- 🕳️ **Prendas no chão:** a cada 3 prendas normais que caem ao chão, perdes uma vida. O contador `0/3`, ao lado das vidas, mostra quantas já caíram.
- 🟡 **Prendas amarelas:** valem +1 ponto e desbloqueiam um colecionável. São raras (2,5%) e, se caírem ao chão, não contam para o contador.

O jogo vai ficando mais difícil com o tempo: as prendas caem mais depressa, aparecem mais seguidas e há cada vez mais presentes pretos.

## Colecionáveis

Há **11 fotografias** para desbloquear. Cada prenda amarela apanhada desbloqueia uma ao acaso, entre as que ainda te faltam. Carrega em **C** no menu para ver a tua coleção: as que ainda não tens aparecem com `?`.

- As fotografias estão na pasta `colecionaveis/`, como `1.png` a `11.png` (só PNG ou GIF).
- Os nomes mostrados por baixo de cada uma estão na lista `COLECIONAVEIS`, no topo do `joguinho.py`.
- O progresso fica guardado em `colecionaveis.json`, no computador onde jogas.


*Um Curso, uma Família Informática!* 🎄
