window.GAME_CONFIG = {
  "settings": {
    "title": "Tag Along!",
    "startingQueue": 1,
    "baseSpeed": 430,
    "maxSpeed": 760,
    "speedRampPerSecond": 7,
    "speedPerMember": 12,
    "gravity": 3000,
    "jumpVelocity": 700,
    "maxJumpHoldMs": 250,
    "runFrameMs": 135,
    "opposingSpeed": 110,
    "queueSpacing": 40,
    "characterWidth": 84,
    "characterHeight": 106,
    "catchWidth": 84,
    "catchHeight": 104,
    "showNames": true,
    "nameSize": 8,
    "chances": {
      "walker": 1,
      "vehicle": 1,
      "obstacle": 1,
      "pit": 1,
      "canal": 1,
      "flyer": 1
    },
    "boatDeckY": 14,
    "boatDrift": 30,
    "gapMin": 0.7,
    "gapMax": 1.1,
    "canalGapMin": 0.29,
    "canalGapMax": 0.37,
    "twoBoatChance": 0.75,
    "pitWidth": 0.6,
    "poopChance": 0.35
  },
  "characters": [
    {
      "id": "char1",
      "name": "Mestre Roldão",
      "catchName": "Lodo Roldão",
      "sprites": [
        "images/roldao_run1.png",
        "images/roldao_run2.png",
        "images/roldao_catch.png"
      ]
    },
    {
      "id": "char2",
      "name": "Mestre Varela",
      "catchName": "Lodo Varela",
      "sprites": [
        "images/varela_run1.png",
        "images/varela_run2.png",
        "images/varela_catch.png"
      ]
    },
    {
      "id": "char3",
      "name": "Mestre Panças",
      "catchName": "Lodo Panças",
      "sprites": [
        "images/pancas_run1.png",
        "images/pancas_run2.png",
        "images/pancas_catch.png"
      ]
    },
    {
      "id": "char4",
      "name": "Mestre Machado",
      "catchName": "Lodo Machado",
      "sprites": [
        "images/machado_run1.png",
        "images/machado_run2.png",
        "images/machado_catch.png"
      ]
    },
    {
      "id": "char5",
      "name": "Mestre Rita",
      "catchName": "Lama Rita",
      "sprites": [
        "images/rita_run1.png",
        "images/rita_run2.png",
        "images/rita_catch.png"
      ]
    },
    {
      "id": "char6",
      "name": "Marnoto Sid",
      "catchName": "Lodo Sid",
      "sprites": [
        "images/sid_run1.png",
        "images/sid_run2.png",
        "images/sid_catch.png"
      ]
    },
    {
      "id": "char7",
      "name": "Salineira Mariana",
      "catchName": "Lama Mariana",
      "sprites": [
        "images/mariana_run1.png",
        "images/mariana_run2.png",
        "images/mariana_catch.png"
      ]
    },
    {
      "id": "char8",
      "name": "Marnoto Barreira",
      "catchName": "Lodo Barreira",
      "sprites": [
        "images/barreira_run1.png",
        "images/barreira_run2.png",
        "images/barreira_catch.png"
      ]
    },
    {
      "id": "char9",
      "name": "Moça Neiis",
      "catchName": "Lama Neis",
      "sprites": [
        "images/ines_run1.png",
        "images/ines_run2.png",
        "images/ines_catch.png"
      ]
    },
    {
      "id": "char10",
      "name": "Moço Cálix",
      "catchName": "Lodo Cálix",
      "sprites": [
        "images/calix_run1.png",
        "images/calix_run2.png",
        "images/calix_catch.png"
      ]
    },
    {
      "id": "char11",
      "name": "Moço Chuta",
      "catchName": "Lodo Chuta",
      "sprites": [
        "images/chuta_run1.png",
        "images/chutas_run2.png",
        "images/chuta_catch.png"
      ]
    }
  ],
  "obstacles": [
    {
      "id": "farol",
      "name": "Farol da Barra",
      "image": "images/obstacle1.svg",
      "width": 60,
      "height": 118,
      "damage": 2,
      "spawnWeight": 3
    },
    {
      "id": "boia",
      "name": "Boia de salvação",
      "image": "images/obstacle2.svg",
      "width": 82,
      "height": 88,
      "damage": 2,
      "spawnWeight": 3
    },
    {
      "id": "monte_sal",
      "name": "Monte de sal",
      "image": "images/obstacle3.svg",
      "width": 124,
      "height": 80,
      "damage": 2,
      "spawnWeight": 3
    },
    {
      "id": "tripas",
      "name": "Banca de tripas",
      "image": "images/obstacle4.svg",
      "width": 112,
      "height": 98,
      "damage": 2,
      "spawnWeight": 3
    },
    {
      "id": "ovos_moles",
      "name": "Banca de ovos moles",
      "image": "images/obstacle5.svg",
      "width": 112,
      "height": 98,
      "damage": 2,
      "spawnWeight": 3
    }
  ],
  "vehicles": [
    {
      "id": "vehicle1",
      "name": "Vehicle 1",
      "image": "images/vehicle1.svg",
      "width": 136,
      "height": 76,
      "required": 5,
      "passengers": 1,
      "speed": -25,
      "spawnWeight": 4
    },
    {
      "id": "vehicle2",
      "name": "Vehicle 2",
      "image": "images/vehicle2.svg",
      "width": 170,
      "height": 90,
      "required": 7,
      "passengers": 2,
      "speed": -15,
      "spawnWeight": 3
    },
    {
      "id": "vehicle3",
      "name": "Vehicle 3",
      "image": "images/vehicle3.svg",
      "width": 230,
      "height": 100,
      "required": 10,
      "passengers": 3,
      "speed": 0,
      "spawnWeight": 2
    }
  ],
  "flyers": [
    {
      "id": "gull_low",
      "name": "Gaivota baixa",
      "sprites": [
        "images/gull_up.svg",
        "images/gull_down.svg"
      ],
      "width": 64,
      "height": 40,
      "altitude": "low",
      "speed": 0,
      "spawnWeight": 3
    },
    {
      "id": "gull_high",
      "name": "Gaivota alta",
      "sprites": [
        "images/gull_up.svg",
        "images/gull_down.svg"
      ],
      "width": 64,
      "height": 40,
      "altitude": "high",
      "speed": 0,
      "spawnWeight": 2
    },
    {
      "id": "gull_swoop",
      "name": "Gaivota rasante",
      "sprites": [
        "images/gull_up.svg",
        "images/gull_down.svg"
      ],
      "width": 64,
      "height": 40,
      "altitude": "low",
      "speed": -70,
      "spawnWeight": 2
    }
  ],
  "boats": [
    {
      "id": "moliceiro",
      "name": "Moliceiro",
      "image": "images/moliceiro.svg",
      "width": 240,
      "height": 96,
      "deckHeight": 26,
      "spawnWeight": 1
    }
  ]
};
