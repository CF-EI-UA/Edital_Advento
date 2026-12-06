/* =====================================================================
   Mistério no DETI — A HISTÓRIA
   ---------------------------------------------------------------------
   Tudo o que se lê no jogo vive aqui: a introdução, os atos, os onze
   Trajados e o que cada um diz, as pistas, o apagão, o quadro elétrico,
   a dedução final e a surpresa. O motor (js/motor.js) só lê este objeto
   e dá-lhe vida em 3D.

   Coordenadas [x, z] das salas (para posicionar pessoas e pistas):
     Átrio        x -4..4    z  4..14  │ Anfiteatro         x -16..-4 z 4..14
     Máquinas     x  4..12   z  4..8   │ Rampa              x  8..12  z -2..4
     Corredor     x  8..12   z -16..-2 │ Corredor (fundo)   x 12..30  z -16..-12
     Aquário      x 12..24   z -12..-2 │ Sala da CF         x 24..30  z -12..-2
     Laboratório  x  2..14   z -26..-16│ Makers             x 16..30  z -26..-16
     Servidores   x 30..38   z -20..-8
   (a parte depois da rampa fica mais abaixo: o motor trata da altura sozinho)

   Nos diálogos, cada nó tem { texto, opcoes }. Cada opção pode ter:
     ir: 'no'        → vai para outro nó (sem "ir", fecha a conversa)
     ganha: 'pista'  → o jogador recebe essa pista
     requer: 'pista' (ou lista) → a opção só aparece se o jogador já a tiver
     semPista / requerFlag / semFlag / flag / acao: 'deduzir'
   "reacoes" diz o que cada Trajado responde quando lhe mostras uma pista
   do caderno (opção «📓 Mostrar uma pista…», acrescentada sozinha).
   A opção "Até já." para sair também é acrescentada automaticamente.
   ===================================================================== */
window.HISTORIA = {

  inicio: [0, 12.8, 0], // onde o jogador começa: [x, z, rotação]

  intro: {
    titulo: '🔎 Mistério no DETI',
    subtitulo: 'Quem levou a Taça UA?',
    texto: [
      'Noite de 6 de dezembro. Há umas semanas, a Taça UA desapareceu da reitoria e apareceu, numa manhã, na vitrine do átrio do DETI. Como? Ninguém sabe. Nem a Comissão. Esta noite o edifício está cheio de Trajados e, lá fora, chove como só chove em Aveiro.',
      'Às 23h20, um grito ecoa pelo átrio: <b>a Taça UA desapareceu da vitrine</b>. O Marnoto Sid está inconsolável.',
      'Tu és um Aluvião. Estavas no sítio errado à hora errada, e por isso a tarefa é tua: descobrir o que aconteceu antes da meia-noite. Fala com os onze Trajados, examina o edifício, mostra-lhes as provas e, quando tiveres a certeza, apresenta a tua dedução ao <b>Mestre Roldão</b>, na Sala da Comissão.',
      'Mas cuidado: cada dedução errada vai direta para a tua conta de flexões. <i>O aviso foi dado.</i>',
    ],
  },

  /* Cartões que aparecem no início de cada ato (a chave é a "flag" que o abre) */
  atos: {
    inicio: { ato: 'Ato I', titulo: 'A vitrine vazia', hora: '23h21' },
    ato2: { ato: 'Ato II', titulo: 'Onze álibis', hora: '23h28', texto: 'Onde estava cada Trajado às 23h15? E o que esconde cada um?' },
    apagao: { ato: 'Ato III', titulo: 'Às escuras', hora: '23h47', texto: 'Foi-se a luz no DETI inteiro. Carrega em L para ligar a lanterna.' },
    luzReposta: { ato: 'Ato IV', titulo: 'A dedução', hora: '23h52', texto: 'Já tens tudo. Vai à Sala da Comissão.' },
  },

  // Hora no canto do ecrã (e nos relógios das paredes)
  hora: (j) => (j.temFlag('final') ? '00h00' : j.temFlag('portaAberta') ? '23h59' : j.temFlag('autorizado') ? '23h56'
    : j.temFlag('luzReposta') ? '23h52' : j.temFlag('apagao') ? '23h47' : j.temFlag('ato2') ? '23h28' : '23h21'),

  objetivo: (j) => {
    if (j.temFlag('final')) return 'Aproveita a festa! Fala com quem quiseres.';
    if (j.temFlag('portaAberta')) return 'A porta abriu-se. Entra na Sala dos Servidores.';
    if (j.temFlag('autorizado')) return 'Descobre o código da Sala dos Servidores. Está no registo das câmaras, que foi apagado… mas o git log não esquece.';
    if (j.temFlag('luzReposta')) return 'As luzes voltaram. Vai à Sala da Comissão e apresenta a tua dedução ao Mestre Roldão.';
    if (j.temFlag('apagao')) return 'Apagão! Liga a lanterna (L) e encontra o quadro elétrico: está no corredor, depois da rampa, na parede da esquerda.';
    if (j.temFlag('ato2') && !j.temPista('presencas')) return 'Começa pelo Mestre Machado (corredor do fundo, na altinha com o Moço Xuta): ele fez a chamada das 23h15 a todos os Trajados.';
    if (j.temFlag('ato2')) return `Ninguém da Comissão tem culpa… então quem anda pelo DETI à noite? Ouve os outros Trajados (Aquário, anfiteatro, laboratório) e mostra-lhes as provas do caderno. (${j.falados} interrogados)`;
    if (j.temPista('vitrine') && j.temPista('chave') && j.temPista('pegadas') && j.temFlag('falouSid'))
      return 'Vai à Sala da Comissão (depois da rampa, ao fundo do corredor) contar ao Mestre Roldão o que viste.';
    return 'Fala com o Marnoto Sid e examina o átrio: a vitrine, o chão, tudo. Procura os anéis dourados.';
  },

  // Quando é que a luz vai abaixo (a meio do Ato II)
  apagao: {
    quando: (j) => j.temFlag('ato2') && j.temPista('presencas') && j.numPistas >= 9 && j.falados >= 6,
    aviso: '⚡ Foi-se a luz!',
  },

  /* ------------------------------------------------------------------
     PISTAS
     "onde" = [x, altura, z] para pistas que estão no chão do DETI.
     "aparece" = só aparecem depois dessa flag (ex.: durante o apagão).
     As que não têm "onde" ganham-se a falar com alguém.
     ------------------------------------------------------------------ */
  pistas: [
    { id: 'vitrine', icone: '🔍', nome: 'Vitrine aberta', onde: [-2.4, 0.9, 6.5],
      descricao: 'A porta da vitrine está aberta, mas a fechadura está intacta. Ninguém a arrombou: foi aberta com a chave… ou alguém se esqueceu de a fechar.' },
    { id: 'chave', icone: '🗝️', nome: 'Chave mestra caída', onde: [-0.4, 0, 7.4],
      descricao: 'Um molho enorme de chaves com uma etiqueta gasta: «DETI — CHAVE MESTRA». Nenhum Trajado tem uma destas. Quem é que anda com a chave de todas as portas?' },
    { id: 'embrulho', icone: '🎁', nome: 'Papel de embrulho rasgado', onde: [2.3, 0, 12.6],
      descricao: 'Um pedaço de papel de embrulho de Natal, rasgado, preso junto ao balcão da entrada. Tem uma etiqueta escrita à mão: «Para a C…». O resto foi-se. Cheira ligeiramente a bolo-rei.' },
    { id: 'pegadas', icone: '👣', nome: 'Pegadas molhadas', onde: [10.6, 0, -3.4],
      descricao: 'Pegadas grandes (um 45, pelo menos), molhadas da chuva. Vêm da entrada, passam pela vitrine, descem a rampa e seguem pelo corredor até à porta da Sala dos Servidores. Os Trajados estão cá dentro desde as 22h, quando ainda não chovia: quem deixou isto veio de fora há pouco.' },
    { id: 'bifana', icone: '🥪', nome: 'Bifana meio comida', onde: [21.5, 0, -12.6],
      descricao: 'Uma bifana com duas dentadas, abandonada no corredor. Ainda está morna. Crime grave, mas talvez não seja ESTE crime.' },
    { id: 'nota', icone: '📝', nome: 'Nota «Estais avisados»', onde: [22.7, 1.0, -15.4],
      descricao: '«Estais avisados: quem usar a impressora 3D do Makers sem autorização vai ao chão. — M. Barreira». Ameaçador… mas fala da impressora, não da Taça.' },
    { id: 'replica', icone: '🖨️', nome: 'Réplica 3D da Taça', onde: [22, 0.6, -19.6],
      descricao: 'Uma impressora 3D do Makers está a imprimir… uma Taça UA. Progresso: 47%. Começou às 22h00, muito antes do desaparecimento. Não é a Taça verdadeira: é de plástico e ainda não tem asas.' },
    { id: 'cabos', icone: '🔌', nome: 'Extensões por baixo da porta', onde: [29.4, 0, -14.4],
      descricao: 'Duas extensões laranja entram por baixo da porta da Sala dos Servidores. Uma tem uma etiqueta: «AQUÁRIO — NÃO LEVAR». Alguém levou.' },
    { id: 'purpurinas', icone: '✨', nome: 'Rasto de purpurinas', onde: [25.4, 0, -14.2], aparece: 'apagao',
      descricao: 'Purpurinas douradas no chão do corredor, a brilhar à luz da lanterna. Fazem um rasto até à porta da Sala dos Servidores. Isto não é coisa de um guardião. É coisa de festa.' },
    { id: 'fotos', icone: '📸', nome: 'As 14 fotografias do Marnoto Sid',
      descricao: 'Catorze fotografias do Marnoto Sid com a Taça UA, tiradas entre as 23h00 e as 23h02. Na última vê-se, ao fundo, a porta da vitrine aberta. Ninguém a arrombou: ficou aberta. Pelo Marnoto Sid.' },
    { id: 'miau', icone: '🐱', nome: 'O chamamento',
      descricao: 'Às 23h15, o Moço Xuta e o Mestre Machado miaram três vezes no corredor para testar a lenda do DETI: «se miares, o Fidalgo aparece». Dois minutos depois ouviram passos a descer a rampa. E chaves.' },
    { id: 'cigarro', icone: '🚬', nome: 'A pausa para fumar do Moço Cálix',
      descricao: 'Às 23h14, no pátio a fumar (o terceiro cigarro da hora), o Moço Cálix viu passar alguém de casaco escuro e lanterna, a sacudir a chuva, com uma caixa grande debaixo do braço, a caminho da entrada. Não era ninguém de traje.' },
    { id: 'tilintar', icone: '🔔', nome: 'Tilintar de chaves',
      descricao: 'A Moça Neiis ouviu, às 23h16, um tilintar de muitas chaves no átrio, seguido de passos calmos, de quem conhece o edifício de olhos fechados. E depois um «ups» baixinho.' },
    { id: 'ronda', icone: '🔦', nome: 'O guardião do DETI',
      descricao: 'Segundo o Mestre Varela, o Fidalgo, o guardião do DETI, faz a ronda ao edifício todas as noites, de casaco escuro e lanterna. É o único que tem a chave de todas as portas.' },
    { id: 'presencas', icone: '📋', nome: 'Chamada das 23h15',
      descricao: 'Chamada do Mestre Machado pelo walkie-talkie: os onze Trajados responderam e todos têm álibi. Marnoto Sid e Mestre Roldão na Sala da Comissão; Mestre Panças, Mestre Varela e Moço Cálix no Aquário; Salineira Mariana e Moça Neiis no anfiteatro; Marnoto Barreira, Moço Xuta e Mestre Machado no corredor do fundo; Mestre Rita no laboratório, com commits a prová-lo.' },
    { id: 'porta', icone: '🚪', nome: 'A porta das 23h18',
      descricao: 'Às 23h18, o Marnoto Barreira ouviu a porta da Sala dos Servidores abrir e fechar. Estava a meio de uma série. Quando olhou, só viu o corredor vazio e um rasto de água.' },
    { id: 'extensao', icone: '🔋', nome: 'A extensão do Mestre Panças',
      descricao: 'Às 22h50, um miúdo sem traje pediu ao Mestre Panças a extensão grande do Aquário, a de seis tomadas. Disse que era «para uma coisa».' },
    { id: 'registo', icone: '🎥', nome: 'Registo das câmaras (apagado)',
      descricao: 'O ficheiro provas/registo-camaras.txt, com tudo o que as câmaras viram e com o código da porta dos servidores, foi apagado do repositório desta prenda ({pasta}) às 23h19, por alguém que não é da Comissão. Mas o git log não esquece.' },
    { id: 'coro', icone: '🎶', nome: 'O coro nas condutas',
      descricao: 'Durante o apagão, a Salineira Mariana ouviu pelas condutas do ar um coro a cantar o hino do curso, vindo do fundo do corredor. Mal. Meio tom abaixo.' },
    { id: 'risos', icone: '🤭', nome: 'Risinhos atrás da porta',
      descricao: 'Durante o apagão, o Marnoto Barreira ouviu risinhos abafados do outro lado da porta da Sala dos Servidores. E alguém a sussurrar: «shhh, ele está mesmo aqui fora!»' },
    { id: 'sobrecarga', icone: '⚡', nome: 'Sobrecarga nos servidores',
      descricao: 'No quadro elétrico, o circuito das tomadas da Sala dos Servidores estava a puxar 9800 W, oito vezes o normal. Servidores não gastam isto. Alguma coisa lá dentro está ligada à corrente… muita coisa.' },
  ],

  /* ------------------------------------------------------------------
     QUADRO ELÉTRICO (Ato III)
     O GERAL só fica ligado se o consumo total for menor do que o limite.
     ------------------------------------------------------------------ */
  quadro: {
    pos: [8.16, -9.5],
    titulo: '⚡ Quadro elétrico · Piso −1',
    limite: 7000,
    disjuntores: [
      { id: 'atrio', nome: 'Iluminação · Átrio e anfiteatro', watts: 900 },
      { id: 'corredores', nome: 'Iluminação · Corredores', watts: 650 },
      { id: 'aquario', nome: 'Tomadas · Aquário (micro-ondas!)', watts: 1800 },
      { id: 'lab', nome: 'Laboratório e Makers', watts: 2100 },
      { id: 'servidores', nome: 'Tomadas · Sala dos Servidores', watts: 9800, culpado: true },
    ],
    ajuda: 'O GERAL foi abaixo. Antes de o voltares a ligar, vê se algum circuito está a puxar demasiado. Clica num disjuntor para o ligar ou desligar.',
    disparou: 'CLAC! O GERAL voltou a ir abaixo: consumo de {total} W, acima do limite de {limite} W. Algum circuito está a puxar demais.',
    reposto: 'As luzes voltam, uma a uma, pelo DETI inteiro. Do fundo do corredor ouve-se um «ohhh…» desiludido. Estranho.',
    semLuz: 'Já está tudo ligado.',
  },

  /* ------------------------------------------------------------------
     OS ONZE TRAJADOS
     foto / musica = chaves em js/fotos.js e ficheiros em musicas/
     posFinal = onde ficam na festa do fim
     ------------------------------------------------------------------ */
  personagens: [
    {
      id: 'sid', nome: 'Marnoto Sid', foto: 'sid', musica: 'sid', pos: [-0.7, 6.0], posFinal: [28.4, -12.9], adereco: 'claque',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'Estás bem, Aluvião? Calma. Já cantei noventa minutos à chuva com os Ultratuxes, não é um apagão que me assusta.'
            : 'A TAÇA, Aluvião! A TAÇA UA DESAPARECEU! Se os Ultratuxes descobrem, matam-me. Se a reitoria descobre… nem quero pensar. Ajuda-me!'),
          flag: 'falouSid',
          opcoes: [
            { texto: 'Calma, Marnoto Sid. Conta-me tudo desde o início.', ir: 'relato' },
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'A vitrine não foi arrombada. Quem tem a chave dela?', ir: 'chave', requer: 'vitrine', semPista: 'fotos' },
          ],
        },
        relato: {
          texto: 'Às 23h00 a Taça estava na vitrine. Às 23h20 voltei e… NADA! Só a vitrine aberta e o átrio vazio.',
          opcoes: [{ texto: 'Mais alguma coisa?', ir: 'inicio' }],
        },
        alibi: {
          texto: 'Na Sala da Comissão, com o Mestre Roldão, a mostrar-lhe os cânticos novos dos Ultratuxes. Pergunta-lhe, ele confirma.',
          opcoes: [{ texto: 'Certo. Outra coisa…', ir: 'inicio' }],
        },
        chave: {
          texto: 'A vitrine só tem uma chave, e está no meu porta-chaves dos Ultratuxes. Como é que a Taça lá foi parar, ninguém sabe… mas desde que apareceu, quem a guarda sou eu.\n\nÀs 23h00 abri-a para tirar uma fotografia com a Taça. Pronto, catorze. E posso… não a ter fechado.',
          ganha: 'fotos',
          opcoes: [{ texto: 'O teu segredo está seguro… por agora.', ir: 'inicio' }],
        },
        festa: {
          texto: 'ELA ESTÁ AQUI! COM UM LAÇO! Anda cá, Aluvião, tira uma fotografia comigo. Ou catorze.',
          opcoes: [],
        },
      },
      reacoes: {
        chave: 'Chave mestra? Não é minha, a minha tem um porta-chaves dos Ultratuxes. Uma chave dessas é de quem abre o DETI inteiro.',
        pegadas: 'Pegadas molhadas? Eu entrei às 21h, ainda nem chovia. Não são minhas.',
        fotos: 'APAGA ISSO DA TUA CABEÇA. E do caderno. Por favor.',
        sobrecarga: 'Nove mil watts nos servidores? E se estão a derreter a Taça?! Não. Não penses nisso.',
      },
      semReacao: 'Não sei o que isso tem a ver com a Taça.',
    },
    {
      id: 'xuta', nome: 'Moço Xuta', foto: 'xuta', musica: 'xuta', pos: [19.6, -14.6], posFinal: [27.2, -13.6], adereco: 'bola',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'Foi-se a luz e a bola caiu. Primeira vez esta noite, juro.'
            : 'Ei, cuidado com a bola! Estou na altinha com o Mestre Machado. Já vamos em trezentos toques sem cair.'),
          opcoes: [
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Ouviste alguma coisa estranha esta noite?', ir: 'miau' },
            { texto: 'Esta bifana meio comida… é tua?', ir: 'bifana', requer: 'bifana', semFlag: 'xutaBifana' },
          ],
        },
        alibi: {
          texto: 'Aqui no corredor, na altinha com o Mestre Machado, desde as 23h. O Marnoto Barreira está ali à porta dos servidores, a fazer flexões.',
          opcoes: [{ texto: 'Ok. E mais?', ir: 'inicio' }],
        },
        miau: {
          texto: 'Epá… isto se calhar é culpa nossa. Dizem que se miares no DETI, o Fidalgo aparece. Às 23h15 eu e o Mestre Machado miámos três vezes, para ver se era verdade.\n\nDois minutos depois ouvimos passos a descer a rampa. E chaves. Muitas chaves.',
          ganha: 'miau',
          opcoes: [{ texto: 'Interessante…', ir: 'inicio' }],
        },
        bifana: {
          texto: '…Estava sozinha num prato no Aquário, às 23h10. Tinha de manter a energia, Aluvião.\n\nNão digas nada ao Mestre Panças, por favor.',
          flag: 'xutaBifana',
          opcoes: [{ texto: 'Veremos.', ir: 'inicio' }],
        },
        festa: { texto: 'Isto merece uma altinha de celebração! Mestre Machado, bola!', opcoes: [] },
      },
      reacoes: {
        pegadas: 'Não são minhas, eu calço 41. Aquilo é um 45, pelo menos.',
        ronda: 'O Fidalgo! Então a lenda é verdade! Miámos e ele veio!',
        presencas: 'O Mestre Machado faz a chamada sempre. Até a meio da altinha, sem deixar cair a bola.',
        bifana: 'Eu… já confessei. Ou não? Se não confessei, isto não é meu.',
      },
      semReacao: 'Não sei nada disso. Eu só sei de bola.',
    },
    {
      id: 'barreira', nome: 'Marnoto Barreira', foto: 'barreira', musica: 'barreira', pos: [28.3, -15.4], posFinal: [29.0, -15.5], adereco: 'halteres',
      entrada: (j) => (j.temFlag('final') ? 'festa' : j.temFlag('autorizado') ? 'liberado' : 'inicio'),
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'Psst. Aluvião. Aproximai-vos. A Firewall tem uma coisa para vos contar.'
            : 'ALTO LÁ, Aluvião! Estais diante da Sala dos Servidores e eu sou a vossa Firewall. Ninguém entra sem ordem do Mestre de Curso!'),
          opcoes: [
            { texto: 'O que ouvistes durante o apagão?', ir: 'risos', requerFlag: 'apagao', semPista: 'risos' },
            { texto: 'Porque é que a porta está trancada?', ir: 'porta' },
            { texto: 'Onde estáveis às 23h15?', ir: 'alibi' },
            { texto: 'Ouvistes alguma coisa esta noite?', ir: 'ouviu' },
            { texto: 'Esta nota «Estais avisados» é vossa?', ir: 'nota', requer: 'nota' },
          ],
        },
        porta: {
          texto: 'A porta fecha-se sozinha e o código muda todas as noites. O desta noite estava no registo das câmaras… que, curiosamente, desapareceu.',
          opcoes: [{ texto: 'Muito estranho.', ir: 'inicio' }],
        },
        alibi: {
          texto: 'Aqui mesmo, desde as 23h, a guardar esta porta e a fazer as minhas séries. O Moço Xuta e o Mestre Machado estavam na altinha ao lado. A bola acertou-me três vezes.',
          opcoes: [{ texto: 'Impressionante.', ir: 'inicio' }],
        },
        ouviu: {
          texto: 'Às 23h18 ouvi esta porta abrir e fechar. Estava a meio de uma série e não me virei logo. Quando olhei, só vi o corredor vazio… e um rasto de água no chão.\n\nA Firewall não falhou. A Firewall estava em série.',
          ganha: 'porta',
          opcoes: [{ texto: 'Jamais.', ir: 'inicio' }],
        },
        nota: {
          texto: 'Claro que é minha! Quem mais escreveria «estais»? Mas é sobre a impressora 3D do Makers, não sobre a Taça.',
          opcoes: [{ texto: 'Anotado.', ir: 'inicio' }],
        },
        risos: {
          texto: 'Quando a luz foi abaixo, ouvi do outro lado desta porta risinhos. Muitos. E alguém a sussurrar: «shhh, ele está mesmo aqui fora!»\n\nOs servidores não se riem, Aluvião.',
          ganha: 'risos',
          opcoes: [{ texto: 'Isso é… muito estranho.', ir: 'inicio' }],
        },
        liberado: {
          texto: 'O Mestre Roldão deu-vos autorização? Então a Firewall deixa-vos passar. Mas o código desta noite não vo-lo sei dar: está no registo que alguém apagou.',
          opcoes: [{ texto: 'Porque é que a porta está trancada?', ir: 'porta' }],
        },
        festa: { texto: 'Estiveram lá dentro o tempo todo?! A um metro da Firewall?! …A Firewall precisa de uma série extra.', opcoes: [] },
      },
      reacoes: {
        cabos: 'Cabos por baixo da porta? Já estavam assim quando cheguei, às 23h. Pensei que fosse coisa dos servidores.',
        pegadas: 'O rasto de água! Eu disse-vos. A Firewall nunca mente.',
        replica: 'Então era o Mestre Machado que andava a usar a impressora! Vou ter de escrever outra nota.',
        sobrecarga: 'Nove mil e oitocentos watts?! Isso não são servidores.',
        coro: 'A Salineira Mariana também ouviu? Então não estou maluco.',
      },
      semReacao: 'A Firewall não comenta provas que não compreende.',
    },
    {
      id: 'pancas', nome: 'Mestre Panças', foto: 'pancas', musica: 'pancas', pos: [14.3, -10.4], posFinal: [25.6, -14.8], adereco: 'tabuleiro',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'O micro-ondas desligou-se a meio de uma bifana. A MEIO, Aluvião.'
            : 'Entra, entra! Queres uma bifana? Trouxe para a Comissão inteira.'),
          opcoes: [
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Notaste alguma coisa estranha esta noite?', ir: 'estranho' },
            { texto: 'Passou por aqui alguém sem traje?', ir: 'extensao' },
            { texto: 'Encontrei uma bifana meio comida no corredor…', ir: 'bifana', requer: 'bifana' },
          ],
        },
        alibi: {
          texto: 'Sempre aqui no Aquário, com o Mestre Varela e o Moço Cálix, a aquecer bifanas.',
          opcoes: [{ texto: 'Ok.', ir: 'inicio' }],
        },
        estranho: {
          texto: 'Notei! Desapareceu-me uma bifana da mesa por volta das 23h10. Uma bifana INTEIRA. A Taça é importante, mas tenhamos prioridades.',
          opcoes: [{ texto: 'Vou investigar isso também.', ir: 'inicio' }],
        },
        extensao: {
          texto: 'Por acaso, sim. Às 22h50 apareceu à porta um miúdo sem traje a pedir a extensão grande do Aquário. Disse que era «para uma coisa». Emprestei. Se calhar devia ter perguntado que coisa.',
          ganha: 'extensao',
          opcoes: [{ texto: 'Se calhar devias.', ir: 'inicio' }],
        },
        bifana: {
          texto: (j) => (j.temFlag('xutaBifana')
            ? 'Foi o Moço Xuta?! Vai lavar as panelas amanhã.'
            : 'No corredor?! Meio comida?! Quando apanhar o culpado, vai ao chão.'),
          opcoes: [{ texto: 'A justiça será feita.', ir: 'inicio' }],
        },
        festa: { texto: 'Bolo-rei! Eu sabia que cheirava a bolo-rei! E a minha extensão está ali. Pronto, podem ficar com ela. Até segunda.', opcoes: [] },
      },
      reacoes: {
        sobrecarga: 'Nove mil watts? A minha extensão! Eu sabia que era «para uma coisa».',
        cabos: 'Aquela extensão laranja é a do Aquário! A que eu emprestei!',
        embrulho: 'Cheira a bolo-rei. Alguém anda a esconder bolo-rei no DETI e não me convidou.',
        bifana: 'Essa bifana tem marcas de dentes de alguém novo e cheio de energia. Estou só a dizer.',
      },
      semReacao: 'Isso não se come, pois não? Então não sei.',
    },
    {
      id: 'calix', nome: 'Moço Cálix', foto: 'calix', musica: 'calix', pos: [16.6, -10.5], posFinal: [26.6, -15.4], adereco: 'panela',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'A stream caiu! Já voltei pelos dados móveis. O chat está em pânico.'
            : 'Shhh, estou em direto na Twitch, a lavar esta panela. Diz olá ao chat.'),
          opcoes: [
            { texto: 'Olá, chat. Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Saíste do Aquário em algum momento?', ir: 'cigarro' },
          ],
        },
        alibi: {
          texto: 'A lavar ESTA panela, em direto. Tenho 37 testemunhas. Bem… menos dois minutos.',
          opcoes: [{ texto: 'Que dois minutos?', ir: 'cigarro' }],
        },
        cigarro: {
          texto: 'Às 23h12 fui ao pátio fumar um cigarro.\n\nÀs 23h14 vi passar alguém de casaco escuro e lanterna, a sacudir a chuva, com uma caixa grande debaixo do braço. Ia para a entrada. Não era ninguém de traje.',
          ganha: 'cigarro',
          opcoes: [{ texto: 'Obrigado, Moço Cálix.', ir: 'inicio' }],
        },
        festa: { texto: 'Chat, estão a ver isto?! Os Aluviões todos numa sala de servidores! O chat diz «isto é que é uma Comissão».', opcoes: [] },
      },
      reacoes: {
        embrulho: '«Para a C…»? Cálix começa por C. Só digo isso.',
        ronda: 'Casaco escuro, lanterna, a sacudir a chuva… Era o Fidalgo, Aluvião.',
        extensao: 'Um miúdo sem traje às 22h50? Eu estava de costas, mas o chat viu: diz que levava um gorro de Natal.',
      },
      semReacao: 'O chat não sabe o que isso é. E eu também não.',
    },
    {
      id: 'varela', nome: 'Mestre Varela', foto: 'varela', musica: 'varela', pos: [19.6, -4.4], posFinal: [24.6, -13.2],
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? '😁 Um apagão! No ano passado foi igual: alguém ligou uma árvore de Natal no circuito dos servidores e o DETI foi abaixo.'
            : '😁 Olá, Aluvião! A Taça já fugiu uma vez da reitoria… agora fugiu-nos a nós.'),
          opcoes: [
            { texto: 'E como é que se resolveu, no ano passado?', ir: 'quadro', requerFlag: 'apagao', semFlag: 'luzReposta' },
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Quem é que anda pelo DETI a estas horas?', ir: 'ronda' },
          ],
        },
        quadro: {
          texto: 'O quadro elétrico está no corredor, depois da rampa, na parede da esquerda. Antes de levantares o GERAL, vê que circuito está a puxar demais e desliga-o. Senão vai tudo abaixo outra vez. 😁',
          opcoes: [{ texto: 'Obrigado, Mestre Varela!', ir: 'inicio' }],
        },
        alibi: {
          texto: 'Aqui no Aquário, com o Mestre Panças e o Moço Cálix. Até apareço na stream, ao fundo. 😁',
          opcoes: [{ texto: '😁', ir: 'inicio' }],
        },
        ronda: {
          texto: 'Os Trajados… e o Fidalgo, o guardião do DETI. Faz a ronda todas as noites, de casaco escuro e lanterna. É o único com a chave de todas as portas.\n\nDizem que basta miar no corredor e ele aparece. 😁',
          ganha: 'ronda',
          opcoes: [{ texto: 'De todas as portas…', ir: 'inicio' }],
        },
        festa: { texto: '😁😁 Que noite, Aluvião. Que noite.', opcoes: [] },
      },
      reacoes: {
        cigarro: 'Casaco escuro e lanterna? É o Fidalgo, não há dúvida. 😁',
        chave: 'Uma chave mestra… só conheço uma pessoa que tem uma destas. E não é da Comissão. 😁',
        sobrecarga: 'O que é que gasta tanto lá dentro? Servidores não são. 😁',
        miau: 'Miaram?! Ai, ai. A lenda nunca falha. 😁',
      },
      semReacao: '😁 Não sei, mas gosto da tua energia.',
    },
    {
      id: 'mariana', nome: 'Salineira Mariana', foto: 'mariana', musica: 'mariana', pos: [-14.6, 9.4], posFinal: [27.6, -15.6], adereco: 'notas',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temPista('coro')
            ? '(a sussurrar, pela primeira vez na vida) Aluvião… anda cá. Tenho de te contar uma coisa.'
            : 'AH! ALUVIÃO! 🎶'),
          opcoes: [
            { texto: 'O que ouviste durante o apagão?', ir: 'coro', requerFlag: 'apagao', semPista: 'coro' },
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Ouviste alguma coisa por volta das 23h15?', ir: 'ouviu' },
          ],
        },
        alibi: {
          texto: 'AQUI NO ANFITEATRO, A ENSINAR AS MÚSICAS À MOÇA NEIIS! DESDE AS 22H!',
          opcoes: [{ texto: '(tapar os ouvidos)', ir: 'inicio' }],
        },
        ouviu: {
          texto: 'SE OUVI ALGUMA COISA?! EU ESTAVA A CANTAR! Pergunta à Moça Neiis.',
          opcoes: [{ texto: 'Boa ideia.', ir: 'inicio' }],
        },
        coro: {
          texto: 'Quando a luz foi abaixo, calei-me. E no silêncio ouvi, pelas condutas do ar, um coro lá do fundo do corredor, a cantar o hino do curso.\n\nMEIO TOM ABAIXO! Quem quer que seja precisa de mim. Urgentemente.',
          ganha: 'coro',
          opcoes: [{ texto: 'Vou descobrir quem é.', ir: 'inicio' }],
        },
        festa: { texto: 'ERAM OS ALUVIÕES! A cantar meio tom abaixo! A partir de amanhã, ensaio todos os dias. 🎶', opcoes: [] },
      },
      reacoes: {
        risos: 'Risinhos atrás da porta? Isso é um coro em aquecimento. Conheço bem o som.',
        purpurinas: 'PURPURINAS! Alguém vai dar um espetáculo!',
      },
      semReacao: 'NÃO SEI, MAS SE QUISERES PONHO ISSO NUMA MÚSICA!',
    },
    {
      id: 'neiis', nome: 'Moça Neiis', foto: 'neiis', musica: 'neiis', pos: [-12.6, 6.0], posFinal: [26.0, -12.8],
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'Calma, Aluvião. Respira. Agora vai ao quadro elétrico, que eu também gostava de ver.'
            : 'Olá, Aluvião. Respira, está tudo bem. Bem… menos a Taça.'),
          opcoes: [
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Ouviste alguma coisa? A Salineira Mariana diz que não se ouvia nada.', ir: 'ouviu' },
            { texto: 'Como é que consegues estar tão calma?', ir: 'calma' },
          ],
        },
        alibi: {
          texto: 'Aqui, com a Salineira Mariana. A ouvi-la cantar. Com muita paz interior.',
          opcoes: [{ texto: 'Admirável.', ir: 'inicio' }],
        },
        ouviu: {
          texto: 'Ouvi. Às 23h16, numa pausa entre duas músicas, ouvi muitas chaves a tilintar no átrio. Depois passos calmos, de quem conhece o edifício. E um «ups» baixinho.\n\nNinguém da Comissão anda com tantas chaves.',
          ganha: 'tilintar',
          opcoes: [{ texto: 'Obrigado, Moça Neiis.', ir: 'inicio' }],
        },
        calma: {
          texto: 'Duas horas num anfiteatro com a Salineira Mariana a cantar. Depois disso, nada me assusta.',
          opcoes: [{ texto: 'Faz sentido.', ir: 'inicio' }],
        },
        festa: { texto: 'Viste? Eu disse que estava tudo bem. Agora come bolo-rei, antes que o Mestre Panças chegue lá.', opcoes: [] },
      },
      reacoes: {
        purpurinas: 'Purpurinas. Quem andou com isto vai brilhar até à Páscoa.',
        chave: 'Então era isto que tilintava.',
        coro: 'Um coro… Eram muitos. E desafinados.',
      },
      semReacao: 'Não sei. Mas acredito que vais descobrir.',
    },
    {
      id: 'rita', nome: 'Mestre Rita', foto: 'rita', musica: 'rita', pos: [8.2, -18.3], posFinal: [24.2, -14.6], adereco: 'portatil',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'O git não precisa de luz. Tu precisas: o quadro elétrico fica no corredor, depois da rampa. Vai.'
            : 'Estou a fazer a auditoria ao git log. Tudo o que fazes fica registado, Aluvião.'),
          opcoes: [
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Sabes alguma coisa sobre o registo das câmaras?', ir: 'git' },
            { texto: 'Quem apagou o ficheiro?', ir: 'quem', requer: 'registo' },
            { texto: 'O Marnoto Barreira diz que tem o melhor sotaque da Comissão.', ir: 'sotaque' },
          ],
        },
        alibi: {
          texto: 'Aqui no laboratório. Sozinha, mas tenho commits às 23h12, 23h15 e 23h19. Não há testemunha melhor.',
          opcoes: [{ texto: 'Irrefutável.', ir: 'inicio' }],
        },
        git: {
          texto: 'Sei. As câmaras guardam o registo num ficheiro, no repositório desta prenda, na pasta «provas». E o código da porta dos servidores vai lá escrito.\n\nAlguém apagou esse ficheiro esta noite. Mas o que se apaga do disco não se apaga do git log.',
          ganha: 'registo',
          opcoes: [{ texto: 'O git log não esquece.', ir: 'inicio' }],
        },
        quem: {
          texto: 'O commit que o apagou foi feito às 23h19, e não foi ninguém da Comissão: conheço os commits de todos. A mensagem fala em «provas comprometedoras» e acaba num emoji a pedir silêncio.\n\nIsso não é um criminoso, Aluvião. É alguém com um segredo.',
          opcoes: [{ texto: 'Alguém com um segredo…', ir: 'inicio' }],
        },
        sotaque: {
          texto: 'O Marnoto Barreira?! Lamego é bonito, mas sotaque a sério é o de Penafiel.',
          opcoes: [{ texto: 'Não me meto nisso.', ir: 'inicio' }],
        },
        festa: { texto: 'Isto vai ficar no git log. Mensagem: «a melhor noite do DETI».', opcoes: [] },
      },
      reacoes: {
        nota: '«Estais avisados»… o Marnoto Barreira escreve como fala.',
        sobrecarga: 'Nove mil e oitocentos watts. Os servidores, no máximo, gastam mil e duzentos. Faz as contas, Aluvião.',
        cabos: 'Duas extensões a entrar por baixo de uma porta trancada. Está alguém lá dentro.',
        presencas: 'A chamada do Mestre Machado bate certo com os meus commits.',
      },
      semReacao: 'Isso não aparece no git log.',
    },
    {
      id: 'machado', nome: 'Mestre Machado', foto: 'machado', musica: 'machado', pos: [15.8, -12.85], posFinal: [25.2, -12.6], adereco: 'walkie',
      dialogo: {
        inicio: {
          texto: (j) => (j.temFlag('apagao') && !j.temFlag('luzReposta')
            ? 'Fiz a chamada pelo walkie: os onze Trajados estão bem. Agora alguém tem de ir ao quadro. E esse alguém és tu, Aluvião.'
            : 'Presente! Onde há Faina, há Machado. E onde há bola, também.'),
          opcoes: [
            { texto: 'Onde estavas às 23h15?', ir: 'alibi' },
            { texto: 'Mostra-me a chamada das 23h15.', ir: 'chamada' },
            { texto: 'Porque é que há uma Taça UA a ser impressa no Makers?', ir: 'replica', requer: 'replica' },
            { texto: 'Onde aprendeste a jogar altinha assim?', ir: 'china' },
          ],
        },
        alibi: {
          texto: 'Às 22h estive no Makers, a pôr a impressora a trabalhar. Desde as 23h, aqui no corredor, na altinha com o Moço Xuta.\n\nÀs 23h15 em ponto fiz a chamada a todos os Trajados pelo walkie-talkie. Sem deixar cair a bola.',
          opcoes: [{ texto: 'Uma chamada? Interessante.', ir: 'inicio' }],
        },
        chamada: {
          texto: 'Aqui está. Os onze responderam e todos têm álibi: Sid com o Roldão na Sala da Comissão; Panças, Varela e Cálix no Aquário; Mariana e Neiis no anfiteatro; Barreira, Xuta e eu aqui no corredor; e a Rita no laboratório, com os commits a prová-lo.\n\nSe alguém levou a Taça, não foi ninguém da Comissão. Mas o DETI à noite não tem só Trajados…',
          ganha: 'presencas',
          opcoes: [{ texto: 'Então quem foi…?', ir: 'inicio' }],
        },
        replica: {
          texto: 'Espírito de Faina! Se um dia a reitoria vier buscar a Taça, devolvemos-lhe esta. Ainda vai a meio.',
          opcoes: [{ texto: 'Faz sentido.', ir: 'inicio' }],
        },
        china: {
          texto: 'Na China, Aluvião.',
          opcoes: [{ texto: 'Espetacular.', ir: 'inicio' }],
        },
        festa: { texto: 'Chamada de festa! Trajados: presentes. Aluviões: presentes. Fidalgo: presente. A Taça: PRESENTE.', opcoes: [] },
      },
      reacoes: {
        miau: 'A lenda é verdadeira. Miámos e ele veio.',
        replica: 'A minha réplica! Quando tiver asas vai ficar perfeita.',
        pegadas: 'Um 45 molhado, vindo de fora… Bate certo com os passos que ouvimos depois de miar.',
      },
      semReacao: 'Isso não está na minha chamada. Volta quando estiver.',
    },
    {
      id: 'roldao', nome: 'Mestre Roldão', foto: 'roldao', musica: 'roldao', pos: [28.6, -5.2], posFinal: [28.6, -14.2],
      entrada: (j) => (j.temFlag('final') ? 'festa' : j.temFlag('autorizado') ? 'autorizado' : j.temFlag('luzReposta') ? 'deducao'
        : j.temFlag('ato2') ? 'investigacao' : 'inicio'),
      dialogo: {
        inicio: {
          texto: 'Ainda bem que vieste, Aluvião. Quando alguma coisa desaparece nesta Comissão, quem investiga é o mais novo.\n\nJá foste ao átrio ver a vitrine?',
          opcoes: [
            { texto: 'Sim. Vi a vitrine, uma chave mestra e pegadas molhadas. E falei com o Marnoto Sid.', ir: 'missao', requer: ['vitrine', 'chave', 'pegadas'], requerFlag: 'falouSid' },
            { texto: 'Ainda não vi tudo.', ir: 'ainda' },
            { texto: 'Onde estava o Mestre às 23h15?', ir: 'alibi' },
          ],
        },
        ainda: {
          texto: 'Então vai. Fala com o Marnoto Sid, junto à vitrine, e examina o átrio: a vitrine, o chão, o caminho até à rampa. Procura os anéis dourados. Depois volta.',
          opcoes: [],
        },
        missao: {
          texto: 'Vitrine aberta sem arrombamento, uma chave mestra no chão e pegadas de alguém que veio de fora. Bom trabalho, Aluvião.\n\nAgora quero saber onde estava cada um dos onze Trajados às 23h15. Todos. Até eu, se tiveres coragem de perguntar. Mostra-lhes as provas do teu caderno e vê como reagem: toda a gente esconde alguma coisa.\n\nQuando tiveres tudo, volta. E lembra-te: cada dedução errada vai direta para a tua conta de flexões.',
          flag: 'ato2',
          opcoes: [],
          sair: 'O aviso foi dado.',
        },
        investigacao: {
          texto: 'Então, Aluvião? O quadro já está completo?',
          opcoes: [
            { texto: 'Já sei quem foi!', ir: 'cedo' },
            { texto: 'Preciso de uma dica.', ir: 'dica' },
            { texto: 'Onde estava o Mestre às 23h15?', ir: 'alibi' },
          ],
        },
        cedo: {
          texto: 'Já? Ainda há coisas por explicar neste edifício esta noite. Continua a investigar, Aluvião. Quando chegar a hora, vais saber.',
          opcoes: [{ texto: 'Está bem.', ir: 'investigacao' }],
        },
        deducao: {
          texto: 'As luzes voltaram, Aluvião. Vou fazer-te quatro perguntas e, para cada resposta, quero uma prova do teu caderno. Estás pronto?',
          opcoes: [
            { texto: '⚖️ Estou pronto. Vamos à dedução.', acao: 'deduzir' },
            { texto: 'Preciso de uma dica.', ir: 'dica' },
          ],
        },
        dica: {
          texto: (j) => {
            if (!j.temPista('presencas')) return 'O Mestre Machado faz sempre a chamada às 23h15. Começa por aí: sabendo onde estava cada um, sabes quem NÃO pode ter sido.';
            if (!j.temFlag('apagao')) return `Já sabes onde estava cada Trajado. Agora procura o que não encaixa: quem é que não é da Comissão e anda pelo DETI à noite? Ainda há gente com quem não falaste (${j.falados}/11), e mostra-lhes as tuas provas.`;
            if (!j.temFlag('luzReposta')) return 'Primeiro, a luz. O quadro elétrico fica no corredor, depois da rampa, na parede da esquerda.';
            return 'Pensa em quatro coisas: quem levou a Taça, como a tirou da vitrine, para onde a levou… e o que se passa lá dentro. O Barreira e a Mariana ouviram coisas durante o apagão. E aquele consumo no quadro não é normal.';
          },
          opcoes: [{ texto: 'Obrigado, Mestre.', ir: '_entrada' }],
        },
        alibi: {
          texto: 'Aqui, com o Marnoto Sid, a ouvir os cânticos novos dos Ultratuxes. Ele não se calou um segundo.',
          opcoes: [{ texto: 'Entendido.', ir: '_entrada' }],
        },
        autorizado: {
          texto: 'Já tens a minha autorização. Vai à Sala dos Servidores. O código está no registo das câmaras: o ficheiro foi apagado, mas o git log não esquece.',
          opcoes: [],
        },
        festa: {
          texto: 'Eu, que sei tudo o que se passa nesta Comissão… não sabia de nada. Bom trabalho, Aluvião. Hoje não há flexões para ninguém. …Quase ninguém.',
          opcoes: [],
        },
      },
      reacoes: {
        fotos: 'Catorze fotografias, com a vitrine aberta atrás… Marnoto Sid. Vamos ter uma conversa. Amanhã de manhã.',
        bifana: 'Isso é assunto do Mestre Panças.',
        registo: 'O git log não esquece, Aluvião. Nunca te esqueças tu disso.',
        presencas: 'O Machado nunca falha uma chamada. Se ele diz que os onze estavam onde estavam, estavam.',
      },
      semReacao: 'Guarda isso para a dedução, Aluvião.',
    },

    // Só aparece no fim, na Sala dos Servidores
    {
      id: 'fidalgo', nome: 'Fidalgo, guardião do DETI', foto: 'fidalgo', musica: 'roldao', pos: [36.0, -15.2], aparece: 'final', adereco: 'lanterna',
      roupa: '#1d2433',
      dialogo: {
        festa: {
          texto: 'Boa noite, Aluvião. Vitrine aberta não é sítio para uma Taça, por isso guardei-a aqui. E já que os teus colegas precisavam de uma estrela para a festa…\n\nE sim: quando miam no corredor, eu apareço. Sempre.',
          opcoes: [],
        },
      },
    },
  ],

  /* ------------------------------------------------------------------
     A DEDUÇÃO (Ato IV)
     Para cada pergunta: escolhe a resposta e depois uma prova do caderno.
     ------------------------------------------------------------------ */
  suspeitos: [
    { id: 'sid', nome: 'Marnoto Sid', foto: 'sid', refutacao: 'O Marnoto Sid?! Esteve aqui comigo até às 23h20, a falar da Taça. Ninguém rouba aquilo de que não se cala.' },
    { id: 'barreira', nome: 'Marnoto Barreira', foto: 'barreira', refutacao: 'O Barreira passou a noite a guardar a porta e a fazer flexões, com o Xuta e o Machado ao lado.' },
    { id: 'mariana', nome: 'Salineira Mariana', foto: 'mariana', refutacao: 'A Salineira Mariana esteve a cantar no anfiteatro a noite toda. Ouvia-se até aqui.' },
    { id: 'xuta', nome: 'Moço Xuta', foto: 'xuta', refutacao: 'O Moço Xuta esteve na altinha com o Mestre Machado. Pode ter levado uma bifana, mas a Taça não.' },
    { id: 'calix', nome: 'Moço Cálix', foto: 'calix', refutacao: 'O Moço Cálix esteve em direto na Twitch a lavar uma panela. Tem 37 testemunhas.' },
    { id: 'neiis', nome: 'Moça Neiis', foto: 'neiis', refutacao: 'A Moça Neiis esteve no anfiteatro com a Salineira. Não foi ela.' },
    { id: 'rita', nome: 'Mestre Rita', foto: 'rita', refutacao: 'A Mestre Rita tem commits às 23h12, 23h15 e 23h19. O git log não mente.' },
    { id: 'varela', nome: 'Mestre Varela', foto: 'varela', refutacao: 'O Mestre Varela esteve no Aquário, e até aparece na stream do Cálix, ao fundo, a sorrir.' },
    { id: 'machado', nome: 'Mestre Machado', foto: 'machado', refutacao: 'O Mestre Machado esteve na altinha e fez a chamada às 23h15. Imprimir uma réplica não é crime.' },
    { id: 'pancas', nome: 'Mestre Panças', foto: 'pancas', refutacao: 'O Mestre Panças esteve a aquecer bifanas no Aquário com o Varela e o Cálix.' },
    { id: 'roldao', nome: 'Mestre Roldão', foto: 'roldao', refutacao: 'Acusar o Mestre de Curso, na cara dele? Coragem não te falta… mas eu estive aqui com o Sid.' },
    { id: 'fidalgo', nome: 'Fidalgo, guardião do DETI', foto: 'fidalgo', refutacao: '' },
  ],

  deducao: {
    juiz: 'roldao',
    perguntas: [
      {
        id: 'quem', titulo: 'Quem levou a Taça UA da vitrine?', tipo: 'suspeitos', certa: 'fidalgo',
        provas: ['chave', 'tilintar', 'ronda', 'cigarro'],
        pedeProva: 'O Fidalgo, o guardião do DETI? É uma acusação séria. Mostra-me uma prova de que esteve no átrio esta noite.',
        provaErrada: 'Isso não prova que foi o Fidalgo. Pensa: o que é que só ele tem? O que é que alguém ouviu ou viu?',
        certo: 'Uma chave mestra no chão, chaves a tilintar no átrio às 23h16, um casaco escuro com lanterna a entrar às 23h14… Sim. O Fidalgo esteve no átrio. Próxima pergunta.',
      },
      {
        id: 'como', titulo: 'Como é que a Taça saiu da vitrine sem ninguém a arrombar?', certa: 'aberta',
        opcoes: [
          { id: 'arrombada', icone: '🔨', texto: 'Foi arrombada com cuidado', refutacao: 'A fechadura está intacta, Aluvião. Viste-a com os teus olhos.' },
          { id: 'mestra', icone: '🗝️', texto: 'O Fidalgo abriu-a com a chave mestra', refutacao: 'A chave mestra abre portas, não vitrines. A vitrine tem chave própria, e não é dele.' },
          { id: 'aberta', icone: '🚪', texto: 'A vitrine já estava aberta: o Marnoto Sid esqueceu-se de a fechar' },
          { id: 'replica', icone: '🖨️', texto: 'Foi trocada pela réplica 3D', refutacao: 'A réplica ainda está a 47%, sem asas, no Makers. Ninguém trocava a Taça por meia Taça.' },
        ],
        provas: ['fotos', 'vitrine'],
        pedeProva: 'Esquecida aberta? Prova-mo.',
        provaErrada: 'Isso não prova que a vitrine ficou aberta. Olha outra vez para a própria vitrine.',
        certo: 'Fechadura intacta, porta aberta… e só há uma pessoa nesta Comissão com a chave da vitrine. MARNOTO SID! …Depois tratamos disso. Continua.',
      },
      {
        id: 'onde', titulo: 'Para onde é que a Taça foi levada?', certa: 'servidores',
        opcoes: [
          { id: 'makers', icone: '🛠️', texto: 'Para o Makers', refutacao: 'No Makers só há meia Taça de plástico e uma nota do Barreira. A verdadeira não está lá.' },
          { id: 'aquario', icone: '🐟', texto: 'Para o Aquário', refutacao: 'No Aquário só há bifanas, uma panela e um Mestre Varela a sorrir. A Taça não está lá.' },
          { id: 'servidores', icone: '🔒', texto: 'Para a Sala dos Servidores' },
          { id: 'carro', icone: '🚗', texto: 'Para fora do DETI', refutacao: 'As pegadas entram, Aluvião. Não voltam a sair.' },
        ],
        provas: ['pegadas', 'porta', 'cabos', 'purpurinas'],
        pedeProva: 'A Sala dos Servidores? Trancada, com o Barreira à porta? Prova-mo.',
        provaErrada: 'Isso não mostra para onde foi a Taça. Segue o caminho que alguém deixou no chão.',
        certo: 'As pegadas vão até lá, e às 23h18 a porta abriu-se. A Firewall estava em série. Claro que estava. Última pergunta.',
      },
      {
        id: 'porque', titulo: 'E o que é que se passa dentro da Sala dos Servidores?', certa: 'alguem',
        opcoes: [
          { id: 'nada', icone: '🛡️', texto: 'Nada: é só o sítio mais seguro do DETI', refutacao: 'Nada? Com nove mil watts a ir abaixo e risinhos atrás da porta? Não me parece.' },
          { id: 'alguem', icone: '🤫', texto: 'Está lá alguém a preparar alguma coisa em segredo' },
          { id: 'ia', icone: '🤖', texto: 'Os servidores ganharam consciência e querem a Taça', refutacao: 'Aluvião. Por favor.' },
          { id: 'dormir', icone: '😴', texto: 'O Fidalgo usa a sala para dormir a sesta', refutacao: 'O Fidalgo não dorme. Toda a gente sabe.' },
        ],
        provas: ['sobrecarga', 'risos', 'coro', 'extensao', 'cabos', 'purpurinas', 'embrulho'],
        pedeProva: 'Alguém lá dentro? A preparar o quê? Mostra-me o que te leva a dizer isso.',
        provaErrada: 'Isso não mostra que está lá alguém. Pensa no que se ouviu e no que se gastou durante o apagão.',
        certo: 'Então não é um roubo. Está alguém na Sala dos Servidores a preparar qualquer coisa. E eu não sei o quê… o que me preocupa, porque eu sei tudo o que se passa nesta Comissão.',
      },
    ],
    fim: 'Vai à Sala dos Servidores e vê com os teus próprios olhos. Tens a minha autorização: o Barreira vai deixar-te passar.\n\nO código? Está no registo das câmaras, que alguém apagou às 23h19. Mas tu sabes: o git log não esquece.',
    errado: 'O aviso foi dado. Para o chão: ficas a dever {flexoes}!',
  },

  /* ------------------------------------------------------------------
     A PORTA DOS SERVIDORES
     O código está no ficheiro provas/registo-camaras.txt, que foi
     adicionado num commit e apagado no seguinte. Aqui só fica o hash
     SHA-256 de (sal + código), para não se descobrir lendo o código-fonte.
     ------------------------------------------------------------------ */
  porta: {
    guarda: 'barreira',
    sal: 'deti|',
    hash: 'd5efdf956ceece43a240e855e8dffa2b8e6a619ce1d01070289b82208efffa99',
    bloqueada: 'Vós não passareis! Sem ordem do Mestre de Curso, ninguém toca neste teclado. Ide primeiro à Sala da Comissão.',
    // As dicas vão ficando mais claras a cada tentativa errada. As últimas são uma rede de
    // segurança: se o histórico do git se estragar, o jogo continua a poder ser acabado.
    dicas: [
      'Código errado. O registo das câmaras foi apagado do repositório… mas o git log não esquece.',
      'Código errado. O git log não esquece.',
      'Código errado. O git log não esquece.',
      'Código errado. O git log não esquece.',
      'Código errado. O git log não esquece.',
      'Ainda nada? O Marnoto Barreira tem pena de vós: «O código começa por 7 e acaba em 9. Mais não digo.»',
      'Ainda nada? O Marnoto Barreira tem pena de vós: «O código começa por 7 e acaba em 9. Mais não digo.»',
      'Pronto. O Marnoto Barreira desiste e sussurra-vos o código: 7319. (Mas vão ver o git log, que é aí que está a piada!)',
    ],
    // O ecrã «O último enigma» (sem passos: eles sabem usar o git log)
    guia: {
      titulo: '🔍 O último enigma: o git log',
      intro: 'O código da porta estava no ficheiro <code>{pasta}/provas/registo-camaras.txt</code>, no repositório desta prenda. Alguém o apagou… mas o <b>git log</b> não esquece. Vai ver.',
      caminhos: [],
      nota: 'Depois volta aqui e escreve o código no teclado ao lado da porta.',
    },
  },

  /* ------------------------------------------------------------------
     FINAL
     ------------------------------------------------------------------ */
  final: {
    surpresa: '🎉 SURPRESA!',
    faixa: 'OBRIGADO, COMISSÃO! ❤️',
    titulo: '🏆 Caso encerrado',
    subtitulo: 'Desta vez, não foi um roubo. Foi uma prenda.',
    foto: 'fidalgo',
    musica: 'roldao',
    texto: [
      'A porta abre-se. Está escuro. Alguém sussurra «agora!»… e acendem-se quarenta metros de luzes de Natal. Lá dentro estão <b>os Aluviões de Engenharia Informática</b>, todos, de gorro de Natal e com purpurinas até às orelhas. Ao centro, o <b>Fidalgo</b>, guardião do DETI, ao lado da Taça UA com um laço vermelho.',
      'Afinal, os Aluviões andavam há semanas a preparar uma surpresa para a Comissão de Faina. Às 22h40, o Fidalgo abriu-lhes a Sala dos Servidores, o único sítio do DETI onde a Comissão nunca entra à noite. Às 22h50, pediram a extensão do Mestre Panças «para uma coisa». A coisa eram quarenta metros de luzes, duas colunas e uma chaleira para o chocolate quente.',
      'Às 23h14, o Fidalgo foi ao carro buscar o bolo-rei (o Moço Cálix viu-o passar). Às 23h15, o Moço Xuta e o Mestre Machado miaram e, como manda a lenda, ele apareceu: entrou no átrio, encontrou a vitrine que o Marnoto Sid deixou aberta e levou a Taça para a pôr em segurança… e para ser a estrela da festa. Pelo caminho caíram-lhe a chave mestra e um pedaço de papel de embrulho.',
      'Às 23h19, um Aluvião apagou o registo das câmaras do repositório, para não estragar a surpresa. Esqueceu-se de que o git log não esquece. Às 23h47, a chaleira mais as luzes fizeram ir abaixo o quadro. E tu desligaste-lhes a corrente: acabaram de montar tudo à luz dos telemóveis.',
      'E porque é que ninguém te contou nada? Porque tens 347 mensagens por ler no grupo do curso. 🙃',
      '<b>Veredicto:</b> o Fidalgo está inocente e merece uma estátua. O Marnoto Sid vai ao chão até F9, de felicidade. O Moço Xuta deve uma bifana ao Mestre Panças, e o Mestre Panças quer a extensão de volta. A partir de amanhã, a Salineira Mariana dá aulas de canto aos Aluviões. Todos os dias.',
    ],
    mensagem: [
      'À Comissão de Faina de Engenharia Informática 2026:',
      'obrigado por nos receberem, por nos ensinarem as músicas (mesmo quando as cantamos meio tom abaixo), pelas noites no DETI e por cuidarem de nós como o Fidalgo cuida do DETI. Até quando deixamos a vitrine aberta.',
      'Força, Ultratuxes! 📣 E Feliz Natal! 🎄',
      '<b>Um curso, uma família, Informática.</b>',
      '— Os Aluviões de Engenharia Informática',
    ],
    /* Gancho para a próxima prenda: aparece no fim, depois da mensagem */
    continua: {
      pergunta: '🤫 Só fica uma pergunta, que nem a Comissão nem os Aluviões sabem responder: como é que a Taça UA foi roubada?',
      botao: 'Queremos saber!',
      resposta: 'Nós também. Essa história não cabe numa noite… <b>Fiquem atentos ao Advento.</b> 🎄',
    },
  },
};
