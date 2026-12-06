# 🔎 Mistério no DETI: Quem levou a Taça UA?

## EDITAL DE OCORRÊNCIA
**Comunicado oficial dos Aluviões à MUI NOBRE Comissão de Faina de Engenharia Informática**

Caríssimos Mestres, Marnotos, Salineira, Moços e Moça

Na noite de 6 de dezembro, por volta das 23h20, foi dado como desaparecido o objeto mais estimado deste departamento: **a Taça UA**, até então guardada na vitrine do átrio do DETI, onde tinha aparecido umas semanas antes, sem que ninguém saiba como. Nem a Comissão.

O Marnoto Sid, líder dos Ultratuxes, encontra-se inconsolável. Os Ultratuxes exigem respostas. A reitoria, felizmente, ainda não sabe de nada.

Por ordem do Mestre de Curso, foi aberta uma investigação. Todos os onze Trajados são, até prova em contrário, **suspeitos**. Cada um será interrogado e os seus álibis verificados um a um.

Advertimos desde já que toda a acusação sem fundamento será punida nos termos habituais. Estareis certamente familiarizados com a tabela: `F0`, `F1`, `F2`…

Recordai-vos ainda de que neste caso, como em todos, **o `git log` dificilmente se esquece**. O que se apaga do disco nem sempre se apaga da história.

*O aviso foi dado.*

---

## Como jogar

1. Faz download ou clone do repositório (ou só desta pasta). Se fizeres download, **extrai o ZIP** antes de abrir o jogo.
2. Abre o ficheiro **`index.html`** desta pasta no browser (Chrome, Firefox ou Edge), num computador.
3. Não é preciso instalar nada nem ter internet.
4. **Computador mais fraco?** No ecrã inicial escolhe **⚡ Leve** nos gráficos (ou carrega em `G` durante o jogo). Se o jogo detetar que está lento, muda sozinho para o modo leve.

| Tecla | Ação |
|---|---|
| `W` `A` `S` `D` | andar (`Shift` para correr) |
| Rato / touchpad | olhar à volta (clica no jogo para prender o cursor; `Esc` solta-o) |
| `←` `→` ou `Q` `R` | rodar só com o teclado (dá para jogar sem rato) |
| clique | o mesmo que `E` |
| `X` | andar sozinho para a frente (`X` ou `S` para parar) |
| 2 dedos no touchpad / roda do rato | andar para a frente e para trás |

💻 **Só com o touchpad:** 1 dedo olha, 2 dedos andam, um toque fala ou apanha pistas. No Windows o touchpad desliga-se enquanto seguras uma tecla; se quiseres usar os dois ao mesmo tempo, usa o `X` para andar ou muda em Definições → Touchpad → Sensibilidade → *Mais sensível*.

| `E` | falar com um Trajado / examinar uma pista |
| `1`–`9` | escolher a resposta num diálogo |
| `C` | caderno de detetive |
| `L` | lanterna do telemóvel |
| `M` | ligar / desligar o som |
| `G` | gráficos: alta qualidade / modo leve (para computadores mais lentos) |

A investigação tem quatro atos e demora entre 15 e 20 minutos. Interroga os Trajados, procura as pistas marcadas com um anel dourado e **mostra-lhes as provas do caderno**: cada um esconde alguma coisa. A meio da noite, alguma coisa vai acontecer no DETI. Quando tiveres o quadro completo, apresenta a tua dedução ao **Mestre Roldão**, na Sala da Comissão.

🔍 **O último enigma está fora do jogo:** para abrir a Sala dos Servidores vais precisar de investigar o **histórico deste repositório** (o `git log`).

## Como foi feito

- 3D com [three.js](https://threejs.org) (incluído em `lib/`, com a respetiva licença MIT), sem mais dependências.
- As caras dos Trajados (em `js/fotos.js`) e as músicas (em `musicas/`) vieram do **dia 1**. A cara do guardião e as dos Aluviões vêm do **dia 3**.
- `js/motor.js`: o mundo em 3D, a luz, o movimento, os diálogos, o apagão, o quadro elétrico, a dedução, o teclado da porta e o final.
- `js/historia.js`: tudo o que se lê no jogo (os atos, os Trajados, as pistas, a dedução e o final).

---

## 🤫 E a Taça?

Ainda há uma pergunta que nem a Comissão nem os Aluviões sabem responder: **como é que a Taça UA foi roubada?**

Essa história não cabe numa noite. Fiquem atentos ao Advento.

---

*Um curso, uma família, Informática.* 🎄
