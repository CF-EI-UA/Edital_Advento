/* ============================================================================
   CONFIGURAÇÃO CENTRAL DO SITE — PRENDA DE NATAL PARA A CF
   (Comissão de Faina · Engenharia Informática · Universidade de Aveiro)

   Este ficheiro guarda os textos principais, a música, as palavras das luzinhas
   e o link da surpresa final (o jogo FNAF).
   Podes editar diretamente aqui no GitHub sem mexer no layout!
   ============================================================================ */

window.FAINA_CONFIG = {
  /* --------------------------------------------------------------------------
     REPOSITÓRIO GITHUB (OPCIONAL)
     Quando o site estiver no GitHub, cola aqui o URL do repositório
     (ex.: 'https://github.com/teu-utilizador/prenda-cf-faina').
     Se deixares vazio, os modais mostram o código pronto a copiar na mesma.
     -------------------------------------------------------------------------- */
  githubRepo: 'https://github.com/CF-EI-UA/Edital_Advento',

  /* --------------------------------------------------------------------------
     MÚSICA DE NATAL
     Coloca o ficheiro MP3 na mesma pasta do index.html com este nome.
     -------------------------------------------------------------------------- */
  musica: {
    ficheiro: 'assets/audio/musica-natal.mp3',
    titulo: 'As Músicas dos Aluviões (Ao vivo no Grito Académico)',
    volumeInicial: 0.45,
  },

  /* --------------------------------------------------------------------------
     CARTA COLETIVA DO CORAÇÃO PARA A CF
     Rever e ajustar à vontade com toda a malta!
     -------------------------------------------------------------------------- */
  carta: {
    data: 'Aveiro, 24 de Dezembro',
    saudacao: 'Queridíssima Comissão de Faina,',
    paragrafos: [
      'Os vossos queridos aluviões reuniram-se com todo o entusiasmo e carinho para vos deixar a última prenda desta nossa sequência especial de Natal. Preparámos desde um mural repleto de fotografias que recordam os nossos melhores momentos até uma surpresa que vale mesmo muito a pena espreitar com atenção.',
      'Aproveitamos para vos agradecer, do fundo do coração, por tudo o que nos proporcionaram e ensinaram nesta primeira metade do nosso percurso. Obrigado pela paciência, pela dedicação e por todas as fainas incríveis em que já tivemos o privilégio de participar ao vosso lado.',
      'Desejamos a todos um excelente e Feliz Natal, com a certeza de que ainda temos muito para viver e partilhar juntos no que aí vem!',
    ],
    fecho: 'Com todo o carinho,',
    assinatura: 'Os vossos Aluviões de EI',
  },

  /* Palavras curtas que sobem ao clicar nas luzinhas do topo */
  palavrasLuzinhas: [
    'Feliz Natal',
    'Obrigado CF',
    'Amamos a Faina',
    'Feito com carinho pelos aluviões',
    'Família',
    'O Tux é o GOAT',
    'Quando é que há faina outra vez',
    'Um curso, uma família, Informática.',
    'A Faina é linda',
  ],

  /* --------------------------------------------------------------------------
     A SURPRESA FINAL — FIVE NIGHTS AT DETI (FNAD)
     -------------------------------------------------------------------------- */
  surpresaFinal: {
    badge: 'Edição Especial · Natal',
    titulo: 'Five Nights at DETI',
    subtitulo: 'A última prenda do Dia 24',
    nota: 'Para as noites em que vos apetece tudo menos dormir... feito com muito carinho pelos vossos aluviões! Sobrevivam até às 6h da manhã — boa sorte!',
    textoBotao: 'Transferir para Windows',
    linkTransferencia: 'https://github.com/CF-EI-UA/Edital_Advento/releases/download/dia-24/Five-Nights-at-DETI-Windows.zip',
    textoBotaoMac: 'Transferir para macOS',
    linkTransferenciaMac: 'https://github.com/CF-EI-UA/Edital_Advento/releases/download/dia-24/Five-Nights-at-DETI-macOS.zip',
  },
};
