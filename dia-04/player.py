"""Modelo do jogador (Lodo / Lama), classes iniciais, inventário e dívida Fn."""

from dataclasses import dataclass, field


ITEMS = {
    "cafe": {
        "name": "Café da Máquina do DETI",
        "desc": "Recupera +25 Cafeína e +15 HP. Sabe a código escrito às 8h da manhã.",
        "usable_in_combat": True,
    },
    "bolo_rei": {
        "name": "Bolo-Rei (sem frutas, ufa!)",
        "desc": "Recupera +45 HP e sobe a moral natalícia. A verdadeira bênção de dezembro.",
        "usable_in_combat": True,
    },
    "prompt_claude": {
        "name": "Prompt de Emergência do Claude",
        "desc": "Em combate: gera 500 linhas de abstração e baralha o adversário 1 turno. Também desenrasca bugs!",
        "usable_in_combat": True,
    },
    "sticker_ultratuxes": {
        "name": "Sticker da Taça UA (Ultratuxes)",
        "desc": "Cola o orgulho dos Ultratuxes no portátil: +6 Ataque neste combate e +10 Espírito Natalício!",
        "usable_in_combat": True,
    },
}


ROLES = {
    "vibe_coder": {
        "name": "Vibe Coder das 3h da Manhã",
        "desc": "+Cafeína, jeito para enigmas. Especial: 'Copiar do Stack Overflow'.",
        "max_hp": 95,
        "max_caffeine": 70,
        "atk": 15,
        "respect": 5,
        "spirit": 10,
        "special_name": "Copiar do Stack Overflow",
        "special_cost": 18,
        "special_desc": "Lança código de 2013 que funciona por milagre (dano elevado).",
    },
    "aluviao_ouro": {
        "name": "Espírito da Faina",
        "desc": "+Respeito e +Espírito Natalício iniciais. Especial: 'Grito de Curso' (dano + cura).",
        "max_hp": 105,
        "max_caffeine": 55,
        "atk": 14,
        "respect": 16,
        "spirit": 18,
        "special_name": "Grito de Curso",
        "special_cost": 16,
        "special_desc": "Causa dano de moral e recupera 22 HP.",
    },
    "loop_infinito": {
        "name": "Tanque dos Loops Infinitos",
        "desc": "+HP e +Ataque bruto. Especial: 'while True:' (prende o adversário em dano massivo).",
        "max_hp": 125,
        "max_caffeine": 45,
        "atk": 18,
        "respect": 8,
        "spirit": 5,
        "special_name": "while True:",
        "special_cost": 20,
        "special_desc": "Lança um loop infinito em Python sem break que derrete a barra de vida.",
    },
}


@dataclass
class Player:
    name: str  # "Lodo" ou "Lama"
    gender: str  # "m" ou "f"
    role_key: str
    role_name: str
    hp: int
    max_hp: int
    caffeine: int
    max_caffeine: int
    atk: int
    special_name: str
    special_cost: int
    special_desc: str
    respect: int = 0
    christmas_spirit: int = 0
    chaos: int = 0
    flexoes_owed: int = 0
    total_flexoes_paid: int = 0
    inventory: dict[str, int] = field(default_factory=dict)
    seals: list[str] = field(default_factory=list)
    trajados_met: list[str] = field(default_factory=list)
    flags: dict[str, object] = field(default_factory=dict)

    @classmethod
    def create(cls, gender: str, role_key: str) -> "Player":
        cfg = ROLES[role_key]
        name = "Lodo" if gender == "m" else "Lama"
        return cls(
            name=name,
            gender=gender,
            role_key=role_key,
            role_name=cfg["name"],
            hp=cfg["max_hp"],
            max_hp=cfg["max_hp"],
            caffeine=cfg["max_caffeine"],
            max_caffeine=cfg["max_caffeine"],
            atk=cfg["atk"],
            special_name=cfg["special_name"],
            special_cost=cfg["special_cost"],
            special_desc=cfg["special_desc"],
            respect=cfg["respect"],
            christmas_spirit=cfg["spirit"],
            inventory={"cafe": 2, "bolo_rei": 1},
        )

    @property
    def artigo(self) -> str:
        return "o" if self.gender == "m" else "a"

    @property
    def sufixo(self) -> str:
        return "o" if self.gender == "m" else "a"

    @property
    def fn_label(self) -> str:
        """Fn onde n = número de flexões em dívida menos 1 (ex: 5 flexões -> F4)."""
        if self.flexoes_owed <= 0:
            return "Nenhuma"
        return f"F{self.flexoes_owed - 1}"

    def heal(self, amount: int) -> int:
        old = self.hp
        self.hp = min(self.max_hp, self.hp + amount)
        return self.hp - old

    def take_damage(self, amount: int) -> int:
        dmg = max(0, amount)
        self.hp = max(0, self.hp - dmg)
        return dmg

    def add_caffeine(self, amount: int) -> int:
        old = self.caffeine
        self.caffeine = min(self.max_caffeine, max(0, self.caffeine + amount))
        return self.caffeine - old

    def add_item(self, key: str, qty: int = 1) -> None:
        self.inventory[key] = self.inventory.get(key, 0) + qty

    def has_item(self, key: str) -> bool:
        return self.inventory.get(key, 0) > 0

    def consume_item(self, key: str) -> bool:
        if self.has_item(key):
            self.inventory[key] -= 1
            if self.inventory[key] <= 0:
                del self.inventory[key]
            return True
        return False

    def total_items(self) -> int:
        return sum(self.inventory.values())

    def add_seal(self, seal_name: str) -> bool:
        if seal_name not in self.seals:
            self.seals.append(seal_name)
            return True
        return False

    def meet(self, trajado_name: str) -> None:
        if trajado_name not in self.trajados_met:
            self.trajados_met.append(trajado_name)

    def has_taca_ua_scarf(self) -> bool:
        return bool(self.flags.get("has_cachecol_taca_ua", False))
