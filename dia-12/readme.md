## 🧩 O que é?

Um minijogo interativo estilo *"Onde Está o Wally?"* criado pelos Aluviões de Engenharia Informática para a **Mui Nobre Comissão de Faina**.

Num encontro de trajados junto às salinas e aos moliceiros de Aveiro, quase toda a gente se veste igual — mas apenas **11 elementos da Comissão de Faina** têm os três sinais verdadeiros ao mesmo tempo. Assim que encontrares todos, desbloqueias uma última surpresa de Natal animada!

## 🎮 Como jogar

1. Corre o ficheiro `natal.py` (ver instruções abaixo).

2. Procura na multidão os **11 trajados verdadeiros** da Comissão de Faina — para serem válidos, têm de cumprir os **3 requisitos** em simultâneo:

   * ✔️ **Gabão preto** no ombro esquerdo dele (à tua direita);

   * ✔️ **Camisa branca** com gravata preta;

   * ✔️ **Pasta** na mão direita dele (à tua esquerda) com **vela de moliceiro**.

3. Clica em cima de cada trajado que encontrares para revelar a sua fotografia e o seu nome no topo da janela.

4. Quando encontrares os **11 membros**, surge a mensagem final e arranca automaticamente o **postal animado de Natal** em `turtle`!

### ⌨️ Controlos

| Ação / Tecla | Efeito | 
| ----- | ----- | 
| **Clique Esquerdo** | Selecionar um trajado na imagem | 
| **Roda do Rato** | Deslocar a imagem na vertical | 
| **Shift + Roda do Rato** | Deslocar a imagem na horizontal | 
| **`+` / `-`** ou **`Ctrl + Roda do Rato`** | Aumentar ou diminuir o zoom (`x0.5`, `x1`, `x2`) | 

## 🛠️ Como correr

Certifica-te de que tens o **Python 3** instalado (com `tkinter` e `turtle`, que já vêm incluídos na instalação padrão do Python).

1. Mantém todos os ficheiros na mesma pasta com a seguinte estrutura:

| Ficheiro / Pasta | Conteúdo | 
| ----- | ----- | 
| `natal.py` | Código principal do minijogo e da animação final | 
| `minijogo.png` | Imagem do desafio com a multidão e as salinas | 
| `fotos/` *(ou na raiz)* | Fotografias dos 11 membros da Comissão de Faina (`.png`) | 

2. Executa o programa no terminal:

   ```
   python natal.py
   
   ```