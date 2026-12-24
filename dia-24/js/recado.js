/* ============================================================================
   RECADO PARA QUEM ABRIR A CONSOLA DO BROWSER
   Só aparece na consola, não mexe em nada da página.
   Para mudar o texto, edita as linhas de RECADO (no máximo 54 letras em cada).
   ============================================================================ */
(function deixarRecadoNaConsola() {
  const RECADO = [
    '',
    { titulo: 'Apanhados a espreitar!' },
    '',
    'Quem abre uma prenda só pode ser de EI.',
    'Levamos para sempre todos os momentos partilhados',
    'convosco, acreditem!',
    '',
    'Obrigado por tudo, CF.',
    { assinatura: 'Os vossos Aluviões' },
    '',
  ];

  const NOITE = '#12291f';
  const TINTA = {
    E: '#ffd76a', // estrelas grandes e friso do casco
    e: '#f4cb6e', // estrelas e luzes douradas
    v: '#ff6b61', // luzes vermelhas e lanterna
    p: '#5cc99a', // luz verde e contorno da vela
    f: '#b39561', // mastro e fio das luzes
    g: '#d3cede', // contorno do gabão
    c: '#e0ab70', // contorno do casco
    n: '#fffcf5', // neve e letras
    a: '#6fb6bd', // água da ria
    r: '#c9564f', // reflexo da lanterna na água
  };
  const FUNDO = {
    V: '#1d5940', // vela
    G: '#2b2933', // gabão
    K: '#050506', // capuz vazio
    M: '#7a4a26', // casco
    S: '#5a3419', // fundo do casco
  };
  // O moliceiro, linha a linha: letras, cor de cada letra e cor por trás de cada letra
  const MOLICEIRO = [
    ['        .        .       *            *               ',
     '        n        n       E            e               ',
     '                                                      '],
    ['   *                  .-\'|`.`-.               .     * ',
     '   e                  ffffppfff               n     e ',
     '                                                      '],
    ['                    o\'   |  `. o-._       .   .-.     ',
     '                    vf   f  pp vfff       n   ccc     ',
     '                          VV                          '],
    ['           .       .-.   |    \\    `-o-.._.-(    `.   ',
     '           n       ggg   f    p    ffeffffffc    cc   ',
     '                          VVVV               MMMM     '],
    [' .             o\' (   )  |  *  \\        .    `-.   \\  ',
     ' n             pf g   g  f  E  p        n    ccc   c  ',
     '                   KKK    VVVVV                 MMM   '],
    ['    .-.      .\'   /`o\'\\  |      \\             |  \\   \\',
     '    ccc      ff   ggegg  f      p             f  c   c',
     '                   GGG    VVVVVV                  MMM '],
    ['   (   `.   o    /  |  \\ |       \\  .        [#] |   |',
     '   c   cc   e    g  g  g f       p  n        vvv c   c',
     '    MMM           GGGGG   VVVVVVV                 MMM '],
    ['    \\    `-.____/___|___\\|________\\______________/   /',
     '    c    cccccccgggggggggfpppppppppccccccccccccccc   c',
     '     MMMM        GGGGGGG  VVVVVVVV                MMM '],
    ['     \\==============================================/ ',
     '     cEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEc ',
     '      MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM  '],
    ['      \\      F E L I Z   N A T A L ,   C F !       /  ',
     '      c      n n n n n   n n n n n n   n n n       c  ',
     '       MMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM   '],
    ['       `.                                        .\'   ',
     '       cc                                        cc   ',
     '         SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS     '],
    [' ~~~~~~~ `-.___________________________________.-\' ~~~',
     ' aaaaaaa ccccccccccccccccccccccccccccccccccccccccc aaa',
     '            SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS       '],
    ['   ~~~    ~~~~~    ~~~    ~~~~~~    ~~~   ~~~~~   ~~~ ',
     '   aaa    aaaaa    aaa    aaaaaa    aaa   aarrr   aaa ',
     '                                                      '],
  ];
  const LARGURA = MOLICEIRO[0][0].length;

  // A primeira linha fica livre, porque a consola põe lá o nome do ficheiro
  let texto = '%c \n';
  const estilos = ['font-size:1px'];

  function pinta(letras, cor, fundo, extra = '') {
    texto += `%c${letras.replace(/%/g, '%%')}`;
    estilos.push(
      'font:12px/15px Menlo,Consolas,"DejaVu Sans Mono",monospace;padding:2px 1px 2px 0;margin-right:-1px;' +
        `color:${cor || NOITE};background:${fundo || NOITE};${extra}`
    );
  }

  pinta(' '.repeat(LARGURA + 4));
  MOLICEIRO.forEach(([letras, cores, fundos]) => {
    texto += '\n';
    pinta('  ');
    let inicio = 0;
    while (inicio < LARGURA) {
      let fim = inicio + 1;
      while (fim < LARGURA && cores[fim] === cores[inicio] && fundos[fim] === fundos[inicio]) fim += 1;
      pinta(letras.slice(inicio, fim), TINTA[cores[inicio]], FUNDO[fundos[inicio]]);
      inicio = fim;
    }
    pinta('  ');
  });
  RECADO.forEach((linha) => {
    const frase = linha.titulo || linha.assinatura || linha;
    const cor = linha.titulo ? TINTA.E : linha.assinatura ? TINTA.e : TINTA.n;
    texto += '\n';
    pinta(`  ${frase}`.padEnd(LARGURA + 4), cor, NOITE, linha.titulo ? 'font-weight:bold;' : '');
  });

  console.log(texto, ...estilos);
})();
