// Cenas: fundo 480x270 + chão andável. Coordenadas em px do fundo.
// horizon: y da linha do horizonte; k: escala do boneco = k * (y - horizon)  (px do fundo por px do sprite)
// floor: polígonos onde se pode andar; block: polígonos dentro do chão onde não se pode (obstáculos sem sprite)
// props: objetos numa camada própria (sprite em x,y). foot = [x, y, w, h] pegada no chão: não se atravessa,
//        e quem tiver os pés acima do fundo da pegada fica atrás do objeto.
// exits: ligações entre cenas, só para o mapa: caminho desenhado e "at" [x, y] onde se aparece ao teleportar
// Fundos sem os objetos e sprites dos objetos: gerados por tools/extract_props.py.
// Contornos: tools/contornos.html (local).
const SCENES = {
  "fundo1": {
    "banner": { "x": 225, "y": 105, "slope": -0.08 },
    "nome": "DETI",
    "bg": "assets/maps/fundo1.png",
    "horizon": 196, "k": 0.024,
    "floor": [[[0, 219], [1, 270], [480, 269], [479, 211], [365, 214], [271, 217], [208, 218], [142, 219], [111, 219], [105, 225], [60, 225], [64, 220], [1, 220]]],
    "block": [[[49, 218], [123, 218], [123, 233], [49, 233]], [[390, 222], [455, 222], [455, 235], [390, 235]]],
    "props": [{ "img": "assets/props/arvore.png", "x": 387, "y": 155, "foot": [387, 222, 67, 13] }],
    "exits": [{ "to": "fundo2", "at": [14, 240] }]
  },
  "fundo2": {
    "nome": "Cantina de Santiago",
    "bg": "assets/maps/fundo2.png",
    "horizon": 93, "k": 0.0126,
    "floor": [[[0, 192], [0, 270], [365, 269], [340, 243], [480, 242], [479, 175], [397, 175], [366, 169], [360, 156], [236, 156], [233, 171], [89, 171], [77, 182], [62, 182], [40, 192], [2, 192]]],
    "block": [[[111, 191], [231, 192], [232, 174], [113, 174]], [[36, 170], [118, 170], [118, 174], [112, 174], [112, 187], [36, 187]], [[294, 150], [312, 150], [312, 171], [294, 171]], [[369, 269], [341, 240], [341, 216], [478, 217], [479, 268], [369, 269]]],
    "props": [{ "img": "assets/props/claraboia_centro.png", "x": 112, "y": 113, "foot": [113, 174, 118, 18] },
    { "img": "assets/props/boneco_neve.png", "x": 260, "y": 156, "foot": [273, 210, 26, 9], "puzzle": "fundo2", "variant": "snowman" },
    { "img": "assets/props/planta.png", "x": 366, "y": 91, "foot": [366, 214, 114, 12] }],
    "exits": [{ "to": "fundo1", "at": [466, 245] },
    { "to": "fundo3", "at": [14, 230] }]
  },
  "fundo3": {
    "nome": "Caixa",
    "bg": "assets/maps/fundo3.png",
    "horizon": 156, "k": 0.0175,
    "floor": [[[0, 181], [480, 181], [480, 270], [0, 270]]],
    "block": [],
    "props": [],
    "exits": [{ "to": "fundo2", "at": [466, 200] },
    { "to": "fundo4", "at": [14, 230] }]
  },
  "fundo4": {
    "nome": "Complexo",
    "bg": "assets/maps/fundo4.png",
    "horizon": 140, "k": 0.0173,
    "floor": [[[0, 184], [480, 182], [480, 270], [0, 270]]],
    "block": [[[58, 178], [68, 178], [68, 186], [58, 186]], [[131, 178], [141, 178], [141, 186], [131, 186]], [[432, 176], [480, 176], [480, 216], [432, 216]]],
    "props": [{ "img": "assets/props/treno.png", "x": 270, "y": 173, "foot": [270, 226, 99, 17] }],
    "exits": [{ "to": "fundo3", "at": [466, 230] },
    { "to": "fundo5", "at": [14, 195] }]
  },
  "fundo5": {
    "nome": "Fotossintese",
    "bg": "assets/maps/fundo5.png",
    "horizon": 118, "k": 0.0147,
    "floor": [[[1, 186], [480, 186], [479, 269], [1, 269], [0, 187]]],
    "block": [[[0, 214], [60, 214], [150, 218], [167, 238], [167, 259], [161, 270], [0, 270]], [[48, 186], [192, 186], [192, 199], [181, 208], [48, 208]], [[283, 186], [427, 186], [427, 207], [292, 207], [283, 195]]],
    "props": [{ "img": "assets/props/claraboia_esq.png", "x": 48, "y": 124, "foot": [48, 196, 125, 12] },
    { "img": "assets/props/claraboia_dir.png", "x": 302, "y": 118, "foot": [302, 195, 123, 12] },
    { "img": "assets/props/arbustos.png", "x": 0, "y": 198, "foot": [0, 214, 150, 20] }],
    "exits": [{ "to": "fundo4", "at": [466, 240] }]
  },
  "inicio": {
    "nome": "Zona de Treino",
    "bg": "assets/maps/treino.svg",
    "horizon": 164, "k": 0.017,
    "floor": [[[0, 175], [480, 175], [480, 270], [0, 270]]],
    "block": [],
    "props": []
  }
};
