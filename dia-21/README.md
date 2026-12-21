# Tag Along!

Jogo de corrida no browser, feito em HTML e JavaScript, com as personagens da Faina e uma cidade à beira-mar inspirada em Aveiro.

**Autores:**
- Vicente Bagagem
- José Gaivoto

---

## Como correr

O jogo não precisa de instalar nada nem de internet.

1. Abre a pasta `dia-21`.
2. Faz duplo clique em **`play.bat`** ou em **`index.html`**.
3. O jogo abre no browser (Chrome, Edge ou Firefox).

## Como jogar

| Tecla / ação | O que faz |
|---|---|
| `Espaço`, `↑`, `W`, `Enter`, clique ou toque | Saltar |
| Manter carregado | Saltar mais alto e mais longe |
| `P` ou `Esc` | Pausa |
| `M` | Ligar/desligar o som |

## O que o jogo faz

Começas com uma personagem a correr. O objetivo é **juntar todas as personagens na fila**. Quando conseguires, aparece a mensagem **"Ganhaste!"** com a distância e o tempo. Se ficares sem ninguém, perdes.

### Personagens

- **Apanhar personagens:** quem ainda não está na fila vem a correr em sentido contrário, com a etiqueta *Lodo* ou *Lama* e o nome (por exemplo, *Lodo Varela*). Choca com ela e ela junta-se ao fim da fila, já com o grau (*Mestre Varela*).
- **Só aparece quem falta:** as personagens aparecem pela ordem do `config.js`. Nunca há duas na estrada ao mesmo tempo e, se perderes alguém, essa pessoa volta a aparecer mais tarde.
- **A fila segue o primeiro:** quando o primeiro da fila salta, todos os que vêm atrás saltam no mesmo sítio.

### O que aparece no caminho

Há 6 tipos de coisas, **todas com a mesma probabilidade** (cerca de 1 em 6). O mesmo tipo nunca aparece duas vezes seguidas.

| Tipo | Como passar | Se falhares |
|---|---|---|
| **Personagens para apanhar** (Lodos e Lamas) | Choca com elas | — |
| **Veículos** (3 tipos) | Com gente suficiente (o veículo mostra, por exemplo, `4 / 7`), choca e derruba-o: ganhas personagens. Com pouca gente, salta-o ou sobe para o tejadilho | Perdes 1 personagem |
| **Obstáculos**: Farol da Barra, boia de salvação, monte de sal, banca de tripas, banca de ovos moles | Salta. O farol é o mais alto e precisa de um salto bem carregado | Perdes 2 personagens |
| **Água** (canais pequenos) | Salta | Quem cai à água perde-se |
| **Canais grandes com moliceiros** | Salta de moliceiro em moliceiro. Um toque curto para cair no barco, salto carregado para chegar à margem. Os barcos balançam | Quem cai à água perde-se |
| **Gaivotas** | **Baixas:** salta por cima. **Altas:** fica no chão e passa por baixo. **Rasantes:** voam contra a fila e podem apanhar quem vem atrás | Perdes 1 personagem |

**Cocó das gaivotas:** quando a fila passa por baixo de uma gaivota alta, há 35% de hipótese de ela fazer cocó na cabeça de alguém. Essa personagem perde-se, aparece "Cocó!" e fica uma mancha no chão.

### Dificuldade

- O jogo acelera com o tempo e com cada personagem que entra na fila.
- Os perigos aparecem muito próximos uns dos outros.

### Ecrã

- Em cima à esquerda: distância percorrida e quantas personagens tens (`Fila 5 / 11`).
- Em cima à direita: cronómetro.
- Por cima de cada personagem: uma etiqueta com o nome.

## Estrutura dos ficheiros

```
dia-21/
├── index.html          o jogo (código, desenho e regras)
├── config.js           personagens, imagens e dificuldade (é aqui que se edita)
├── play.bat            abre o jogo
├── README.md           este ficheiro
└── images/             imagens usadas pelo jogo
    ├── <nome>_run1.png     corrida, passo 1
    ├── <nome>_run2.png     corrida, passo 2
    ├── <nome>_catch.png    Lodo/Lama a vir em sentido contrário
    ├── obstacle1.svg       Farol da Barra
    ├── obstacle2.svg       boia de salvação
    ├── obstacle3.svg       monte de sal
    ├── obstacle4.svg       banca de tripas
    ├── obstacle5.svg       banca de ovos moles
    ├── vehicle1-3.svg      veículos
    ├── gull_up.svg, gull_down.svg   gaivota (asas em cima / em baixo)
    └── moliceiro.svg       moliceiro
```

## Como alterar o jogo

Tudo se muda no **`config.js`**. Depois de guardar, recarrega a página do jogo.

### Acrescentar ou mudar uma personagem

```js
{
  "id": "char12",
  "name": "Mestre Exemplo",        // nome na fila, depois de apanhada
  "catchName": "Lodo Exemplo",     // nome enquanto ainda está por apanhar
  "sprites": [
    "images/exemplo_run1.png",     // corrida 1 (virada para a direita)
    "images/exemplo_run2.png",     // corrida 2 (virada para a direita)
    "images/exemplo_catch.png"     // a vir em sentido contrário (virada para a esquerda)
  ]
}
```

As imagens devem ser PNG com fundo transparente e **recortadas rente à personagem**, sem espaço vazio à volta. Caso contrário, a personagem fica a flutuar acima do chão. As duas imagens de corrida devem ter o mesmo recorte, para a personagem não mudar de tamanho a cada passo. Imagens pequenas (cerca de 300 px de altura) chegam e deixam o jogo mais rápido.

### Obstáculos, veículos, gaivotas e moliceiros

Estão nas listas `obstacles`, `vehicles`, `flyers` e `boats`. Cada um tem:

- a sua imagem (`image`, ou `sprites` nas gaivotas);
- o tamanho (`width`, `height`);
- o `spawnWeight`, que diz com que frequência aparece dentro do seu tipo. Por exemplo, os 5 obstáculos têm todos 3, por isso saem por igual.

Alguns têm opções próprias:

- **Obstáculos:** `damage`, o número de personagens que perdes.
- **Veículos:** `required` (pessoas precisas), `passengers` (personagens que ganhas) e `speed`.
- **Gaivotas:** `altitude` (`"low"` ou `"high"`) e `speed` (negativo = voa contra a fila).
- **Moliceiros:** `deckHeight`, a altura do convés a contar do fundo da imagem.

### Dificuldade (`settings`)

| Opção | O que controla |
|---|---|
| `baseSpeed` / `maxSpeed` | Velocidade inicial e máxima |
| `speedRampPerSecond` | Quanto acelera com o tempo |
| `speedPerMember` | Quanto acelera por cada personagem na fila |
| `chances` | Frequência de cada tipo: `walker` (personagens a apanhar), `vehicle`, `obstacle`, `pit` (água), `canal` (moliceiros), `flyer` (gaivotas). Valores iguais = mesma probabilidade; `2` = o dobro; `0` = nunca |
| `poopChance` | Probabilidade de uma gaivota alta fazer cocó na fila (0 a 1) |
| `gapMin` / `gapMax` | Espaço entre perigos (menor = mais difícil) |
| `canalGapMin` / `canalGapMax` | Distância entre os moliceiros e as margens |
| `twoBoatChance` | Probabilidade de um canal grande ter 2 moliceiros em vez de 1 |
| `boatDrift` | Quanto os moliceiros se mexem |
| `pitWidth` | Largura máxima dos canais pequenos |
| `gravity`, `jumpVelocity`, `maxJumpHoldMs` | Física do salto |
| `characterWidth` / `characterHeight` | Tamanho das personagens da fila |
| `catchWidth` / `catchHeight` | Tamanho dos Lodos e Lamas |
| `nameSize`, `showNames` | Tamanho das etiquetas com o nome, ou escondê-las |

## Tecnologias

- HTML5 Canvas e JavaScript, sem bibliotecas externas
- Som gerado no próprio browser (Web Audio API)
- O recorde de distância fica guardado no browser (`localStorage`)
