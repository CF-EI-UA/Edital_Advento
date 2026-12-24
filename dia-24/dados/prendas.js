/* ============================================================================
   CALENDÁRIO DE ADVENTO — TODAS AS PRENDAS (menu "Prendas")

   Para acrescentar ou corrigir um dia, edita só este ficheiro. Campos:
   - dia        número da portinha (1 a 24)
   - nome       nome da prenda
   - descricao  uma ou duas frases
   - autores    lista de { nome, github } (github é opcional)
   - icone      um dos ícones definidos em prendas.js
   - github     link para a pasta da prenda
   Só há portinhas para os dias da lista. As quartas-feiras (2, 9, 16 e 23)
   ficam de fora, porque nesses dias não havia prenda.
   ============================================================================ */

window.PRENDAS_REPO = 'https://github.com/CF-EI-UA/Edital_Advento';

(() => {
  const pasta = (nome) => `${window.PRENDAS_REPO}/tree/main/${encodeURIComponent(nome)}`;

  window.FAINA_PRENDAS = [
    {
      dia: 1,
      nome: 'Faina Wrapped 2026',
      descricao: 'Um edital com três fragmentos por decifrar. Quem acerta na palavra-passe abre a retrospetiva da CF, com fotografias e uma música para cada um.',
      autores: [{ nome: 'Martim Ribeiro', github: 'martimmgribeiro' }, { nome: 'Alexandre', github: 'Warmoxe' }],
      icone: 'musica',
      github: pasta('dia-01'),
    },
    {
      dia: 3,
      nome: 'Jogo da Fisga de Natal',
      descricao: 'Os trajados são os pássaros e os aluviões são os porcos. Cada membro da CF tem a sua habilidade, da bola do Moço Xuta ao dragão do Mestre Varela.',
      autores: [{ nome: 'David Neto', github: 'DavidNeto-droid' }, { nome: 'Tomás Guerra', github: 'Tomascguerra' }],
      icone: 'alvo',
      github: pasta('dia-03'),
    },
    {
      dia: 4,
      nome: 'Git Push de Natal',
      descricao: 'Um RPG de terminal em Python puro. Atravessa-se a hierarquia da CF, com combates por turnos, dívidas de flexões e cinco finais diferentes.',
      autores: [{ nome: 'Diogo Santos', github: 'diogo-c-santos' }, { nome: 'Guilherme Santos', github: 'P0rtugoose' }],
      icone: 'terminal',
      github: pasta('dia-04'),
    },
    {
      dia: 5,
      nome: 'Wordle de Natal',
      descricao: 'Um Wordle com palavras da Faina, do curso e das nossas tradições. Vale a pena clicar na neve e nas prendas penduradas nas luzes.',
      autores: [{ nome: 'Bernardo Rosa', github: 'bernardo-rosa' }, { nome: 'Miguel Dias Marques', github: 'guel1209' }],
      icone: 'letras',
      github: pasta('dia-05'),
    },
    {
      dia: 6,
      nome: 'Mistério no DETI: Quem levou a Taça UA?',
      descricao: 'Uma investigação em 3D pelo DETI. Interrogam-se os onze Trajados, juntam-se pistas, e o último enigma esconde-se no git log.',
      autores: [{ nome: 'Leonor Azevedo', github: 'leonorazevedo26' }, { nome: 'Afonso Machado', github: 'arfm11' }],
      icone: 'lupa',
      github: pasta('dia-06'),
    },
    {
      dia: 7,
      nome: 'A Faina é Linda',
      descricao: 'Uma música sobre a vida de aluvião, com letra e vídeo próprios. Tem flexões contadas de f0 a f11.',
      autores: [{ nome: 'Miguel Castanheira', github: 'MiguelCastanheira23' }, { nome: 'João Sá', github: 'Joaosa05' }],
      icone: 'video',
      github: pasta('dia-07'),
    },
    {
      dia: 8,
      nome: 'Natal em ASCII',
      descricao: 'Animações de Natal feitas só com caracteres, a correr no terminal: árvore, renas, Pai Natal, fogueira e neve a cair.',
      autores: [{ nome: 'Francisco Nabuco', github: 'nabuco-08' }, { nome: 'Valério Tomé', github: 'VamatoHD' }],
      icone: 'arvore',
      github: pasta('dia-08'),
    },
    {
      dia: 10,
      nome: 'Um Conto de Natal da Faina',
      descricao: 'Um livro ilustrado e em verso, com páginas que se viram no browser. O texto foi escrito sem inteligência artificial.',
      autores: [{ nome: 'Laura Brito', github: 'Laurabrito12' }, { nome: 'Ana Azevedo', github: 'anapedro5' }],
      icone: 'livro',
      github: pasta('dia-10'),
    },
    {
      dia: 11,
      nome: 'Atrás da Bandeira',
      descricao: 'Um aluvião de CT levou a nossa bandeira. É preciso correr, apanhar os onze Tuxes e recuperá-la, com palavras de força da CF pelo caminho.',
      autores: [{ nome: 'Andreia Valente', github: 'andreiastar' }, { nome: 'Diogo Carrola', github: 'DiogoD4C' }],
      icone: 'bandeira',
      github: pasta('dia-11'),
    },
    {
      dia: 12,
      nome: 'Onde Está a CF?',
      descricao: 'Ao estilo de "Onde Está o Wally?": encontrar os onze membros da CF numa multidão de trajados, junto às salinas. No fim há um postal animado.',
      autores: [{ nome: 'Luís Silva', github: 'luisLsilva22' }, { nome: 'Leonardo Cruz', github: 'elmeninoleo' }],
      icone: 'olho',
      github: pasta('dia-12'),
    },
    {
      dia: 13,
      nome: 'Plano de Treino dos Aluviões',
      descricao: 'O plano semanal oficial, com 7000 flexões à segunda e "descanso" à terça, acompanhado de um vídeo.',
      autores: [{ nome: 'Bernardo Rosa', github: 'bernardo-rosa' }, { nome: 'Miguel Dias Marques', github: 'guel1209' }],
      icone: 'haltere',
      github: pasta('dia-13'),
    },
    {
      dia: 14,
      nome: 'Aluvião',
      descricao: 'Um jogo de exploração pela Universidade de Aveiro. Um aluvião tem de completar um edital, com um desafio em cada uma das cinco zonas.',
      autores: [{ nome: 'Afonso Alves', github: 'alvesafonso11' }, { nome: 'Thiago Vicente', github: 'ThiagoAVicente' }],
      icone: 'mapa',
      github: pasta('dia-14'),
    },
    {
      dia: 15,
      nome: 'Encontro no Aquário do DETI',
      descricao: 'Um convite para receber a prenda em pessoa, às 18h15 no aquário do DETI, com um Tux de camisola de EI e gorro de Natal.',
      autores: [{ nome: 'João Freire', github: 'joaofreire08' }, { nome: 'Diana' }],
      icone: 'convite',
      github: pasta('dia- 15'),
    },
    {
      dia: 17,
      nome: 'Apanha as Prendas',
      descricao: 'O Pai Natal apanha as prendas que caem do céu e foge das pretas. As amarelas são raras e desbloqueiam onze fotografias.',
      autores: [{ nome: 'Simão Almeida', github: 'simao177791' }, { nome: 'Gabriel Fragona', github: 'GFragona' }],
      icone: 'prenda',
      github: pasta('dia-17'),
    },
    {
      dia: 18,
      nome: 'Garra da Faina',
      descricao: 'Uma máquina de garra no terminal: ganham-se insígnias da Faina para enfeitar a árvore de Natal. Traz também um vídeo de agradecimento ao Mestre Machado.',
      autores: [{ nome: 'Sofia Santos', github: 'sofia-ssantos' }, { nome: 'Francisco Rodrigues', github: 'franciscorodriguess' }],
      icone: 'garra',
      github: pasta('dia-18'),
    },
    {
      dia: 19,
      nome: 'Whac-a-Aluvião',
      descricao: 'Um jogo de martelo em que os aluviões saem dos buracos. Nos níveis difíceis aparecem Trajados, e bater-lhes é falta gravíssima.',
      autores: [{ nome: 'Gabriel Alvalade', github: 'galvalade' }, { nome: 'Gabriel Gazua', github: 'Gabrielfgazua' }],
      icone: 'martelo',
      github: pasta('dia-19'),
    },
    {
      dia: 20,
      nome: 'Pong de Natal da CF',
      descricao: 'O Pong clássico contra o computador, com neve a cair e um membro da CF à escolha a fazer de bola.',
      autores: [{ nome: 'Ângelo Portela', github: 'Partelas' }, { nome: 'Vieira', github: 'vieira422' }],
      icone: 'pong',
      github: pasta('dia-20'),
    },
    {
      dia: 21,
      nome: 'Tag Along!',
      descricao: 'Uma corrida à beira-mar, inspirada em Aveiro. Junta-se a CF toda na fila, entre moliceiros, ovos moles e gaivotas com má pontaria.',
      autores: [{ nome: 'Vicente Bagagem', github: 'Bagagem13' }, { nome: 'José Gaivoto', github: 'josegaivoto' }],
      icone: 'moliceiro',
      github: pasta('dia-21'),
    },
    {
      dia: 22,
      nome: 'Last Christmas & In This Town',
      descricao: 'Dois vídeos com votos de bom Natal: Last Christmas tocado à guitarra e um In This Town especial para a CF.',
      autores: [{ nome: 'Alba Rosa', github: 'albaarosa' }, { nome: 'Nuno Gomes', github: 'fl4me100' }],
      icone: 'guitarra',
      github: pasta('dia-22'),
    },
    {
      dia: 24,
      nome: 'Para a nossa querida CF',
      descricao: 'A última prenda, feita por todos: uma carta, um mural de fotografias, momentos com cada um de vocês, os votos dos aluviões e o Five Nights at DETI lá no fundo.',
      autores: [{ nome: 'Aluviões de EI' }],
      icone: 'envelope',
      github: pasta('dia-24'),
    },
  ];
})();
