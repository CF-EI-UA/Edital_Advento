"""Motor de combate por turnos (estilo RPG retro / Undertale / Pokémon)."""

from dataclasses import dataclass, field
import random
from player import ITEMS, Player
from ui import Colors, bar, choose, divider, pause, slow_print, speak


BASIC_ATTACK_FLAVOR = [
    "Lanças o clássico 'Na minha máquina funciona!'",
    "Atacas com um `for` dentro de outro `for` desnecessário!",
    "Disparas um IndentationError cirúrgico!",
    "Atiras um cabo Ethernet enrolado como um laço!",
    "Corres um script em Python sem testar antes!",
]

PLAYER_MEME_LINES = [
    "Olha que em Python isto resolvia-se com duas linhas e um `import natal`!",
    "Se isto der erro, não é bug — é uma feature natalícia!",
    "Prometo que depois disto vou fazer commits com mensagens decentes em vez de 'fix2_final'!",
    "Com frio destes no DETI, o meu portátil a 90ºC conta como aquecedor de Natal!",
    "Pelo menos não estou a tentar programar em bloco de notas às três da manhã!",
]


@dataclass
class Enemy:
    name: str
    title: str
    max_hp: int
    atk: int
    moves: list[tuple[str, float]] = field(default_factory=list)
    meme_replies: list[str] = field(default_factory=list)
    mid_fight_line: str = ""
    charge_move_name: str = ""
    charge_warning: str = ""
    color: str = Colors.RED
    is_boss: bool = False
    is_final_boss: bool = False


def _print_battle_hud(player: Player, enemy: Enemy, enemy_hp: int, atk_buff: int) -> None:
    divider(Colors.MAGENTA)
    enemy_bar_color = Colors.RED if enemy_hp > enemy.max_hp * 0.35 else Colors.YELLOW
    print(
        f"  {Colors.BOLD}{enemy.color}{enemy.name}{Colors.RESET} "
        f"{Colors.GRAY}({enemy.title}){Colors.RESET}"
    )
    print(f"  HP Inimigo: {bar(enemy_hp, enemy.max_hp, 22, enemy_bar_color)}")
    print()

    player_bar_color = (
        Colors.GREEN
        if player.hp > player.max_hp * 0.5
        else (Colors.YELLOW if player.hp > player.max_hp * 0.25 else Colors.RED)
    )
    buff_txt = f" {Colors.YELLOW}[+ATK Ultratuxes]{Colors.RESET}" if atk_buff > 0 else ""
    scarf_txt = (
        f" {Colors.CYAN}[Cachecol Taça UA -20% dano]{Colors.RESET}"
        if enemy.is_boss and player.has_taca_ua_scarf()
        else ""
    )
    print(f"  {Colors.BOLD}{Colors.WHITE}{player.name}{Colors.RESET}{buff_txt}{scarf_txt}")
    print(
        f"  HP:         {bar(player.hp, player.max_hp, 18, player_bar_color)}   "
        f"Cafeína: {bar(player.caffeine, player.max_caffeine, 12, Colors.BLUE)}"
    )
    divider(Colors.MAGENTA)
    print()


def _use_item_in_combat(
    player: Player, enemy: Enemy, enemy_hp: int
) -> tuple[bool, int, bool, int]:
    """Permite escolher um item em combate.
    Retorna: (turno_consumido, novo_enemy_hp, atordoou_inimigo, bonus_atk)
    """
    usable = [k for k, v in player.inventory.items() if v > 0 and ITEMS[k]["usable_in_combat"]]
    if not usable:
        slow_print("  Não tens itens utilizáveis na mochila!", color=Colors.RED)
        return False, enemy_hp, False, 0

    options = [f"{ITEMS[k]['name']} (x{player.inventory[k]}) — {ITEMS[k]['desc']}" for k in usable]
    options.append("Voltar atrás")
    idx = choose("Escolhe um item da mochila:", options)
    if idx == len(usable):
        return False, enemy_hp, False, 0

    item_key = usable[idx]
    player.consume_item(item_key)

    if item_key == "cafe":
        c_gain = player.add_caffeine(25)
        h_gain = player.heal(15)
        slow_print(
            f"  Bebeste um Café da Máquina do DETI a escaldar! (+{c_gain} Cafeína, +{h_gain} HP)",
            color=Colors.CYAN,
        )
        return True, enemy_hp, False, 0

    if item_key == "bolo_rei":
        h_gain = player.heal(45)
        player.christmas_spirit += 10
        slow_print(
            f"  Comeste uma fatia generosa de Bolo-Rei (zero frutas cristalizadas!). "
            f"(+{h_gain} HP, +10 Espírito Natalício)",
            color=Colors.GREEN,
        )
        return True, enemy_hp, False, 0

    if item_key == "prompt_claude":
        dmg = random.randint(16, 22)
        enemy_hp = max(0, enemy_hp - dmg)
        slow_print(
            "  Ativaste o Prompt de Emergência do Claude!",
            color=Colors.MAGENTA,
        )
        slow_print(
            f"  O Claude devolve 500 linhas de abstração desnecessária com Docker Compose "
            f"e deixa {enemy.name} completamente baralhad{('a' if 'Mariana' in enemy.name or 'Rita' in enemy.name or 'Neiis' in enemy.name else 'o')}! "
            f"(-{dmg} HP & Perde 1 turno!)",
            color=Colors.YELLOW,
        )
        return True, enemy_hp, True, 0

    if item_key == "sticker_ultratuxes":
        player.christmas_spirit += 10
        slow_print(
            "  Colaste o Sticker da Taça UA (Ultratuxes) no portátil! "
            "Sentes a energia da bancada! (+6 Ataque neste combate, +10 Espírito Natalício)",
            color=Colors.YELLOW,
        )
        return True, enemy_hp, False, 6

    return True, enemy_hp, False, 0


def run_combat(player: Player, enemy: Enemy) -> str:
    """Executa um combate por turnos.
    Devolve: 'victory', 'merged_peacefully', 'chaos_force', ou 'defeat'.
    """
    enemy_hp = enemy.max_hp
    turn = 1
    enemy_stunned = False
    enemy_charging = False
    enemy_weakened = False
    atk_buff = 0
    seals_invoked = False
    mid_announced = False

    slow_print(
        f"  ⚔️  COMBATE INICIADO: {player.name} vs {enemy.name} ({enemy.title})!",
        color=Colors.BOLD + Colors.RED,
    )
    print()

    while enemy_hp > 0 and player.hp > 0:
        if not mid_announced and enemy_hp <= enemy.max_hp // 2:
            mid_announced = True
            if enemy.mid_fight_line:
                speak(enemy.name, enemy.mid_fight_line, title=enemy.title, color=enemy.color)
            elif enemy.is_final_boss:
                speak(
                    enemy.name,
                    f"Nada mau, {player.name}! O teu código até corre sem rebentar à primeira... "
                    "mas agora entramos na Fase 2 do Code Review!",
                    title=enemy.title,
                    color=enemy.color,
                )

        _print_battle_hud(player, enemy, enemy_hp, atk_buff)

        if enemy_charging:
            slow_print(
                f"  ⚠️  AVISO: {enemy.name} está a preparar '{enemy.charge_move_name}'! "
                "Usar Defender (try...except) agora vai dar muito jeito!",
                color=Colors.RED + Colors.BOLD,
            )
            print()

        actions = [
            "Atacar",
            f"Habilidade: {player.special_name} ({player.special_cost} Cafeína)",
            "Defender / `try...except` (Reduz dano e recupera Cafeína)",
            f"Usar Item ({player.total_items()} na mochila)",
            "Mandar Boca / Meme Natalício",
        ]
        action_keys = ["attack", "special", "defend", "item", "meme"]

        if enemy.is_final_boss and not seals_invoked and len(player.seals) > 0:
            actions.append(
                f"★ INVOCAR SELOS DA FAINA ({len(player.seals)} selos)"
            )
            action_keys.append("invoke_seals")

        if enemy.is_final_boss and player.chaos >= 20:
            actions.append(
                f"{Colors.RED}☠️  Executar `git push --force origin main`{Colors.RESET}"
            )
            action_keys.append("chaos_force")

        can_peace_merge = (
            enemy.is_final_boss
            and len(player.seals) >= 4
            and player.respect >= 25
            and player.christmas_spirit >= 30
            and (turn >= 3 or enemy_hp <= int(enemy.max_hp * 0.65))
        )
        if can_peace_merge:
            actions.append(
                f"{Colors.GREEN}🎄 Propor resolver o Merge em equipa{Colors.RESET}"
            )
            action_keys.append("peace_merge")

        chosen_idx = choose(f"Turno {turn} — O que fazes?", actions)
        action = action_keys[chosen_idx]
        defending = False

        # --- TURNO DO JOGADOR ---
        if action == "attack":
            base = player.atk + atk_buff + random.randint(-1, 5)
            crit = random.random() < 0.18
            dmg = int(base * 1.5) if crit else base
            enemy_hp = max(0, enemy_hp - dmg)
            flavor = random.choice(BASIC_ATTACK_FLAVOR)
            crit_txt = " CRÍTICO!" if crit else ""
            slow_print(
                f"  {flavor} Causas {dmg} de dano!{crit_txt}",
                color=Colors.GREEN,
            )

        elif action == "special":
            if player.caffeine < player.special_cost:
                slow_print(
                    f"  Sem Cafeína suficiente! Precisas de {player.special_cost} "
                    f"(tens {player.caffeine}). Usa Defender ou bebe Café!",
                    color=Colors.RED,
                )
                print()
                continue

            player.add_caffeine(-player.special_cost)
            if player.role_key == "vibe_coder":
                dmg = player.atk + atk_buff + random.randint(15, 22)
                enemy_hp = max(0, enemy_hp - dmg)
                slow_print(
                    f"  Usaste '{player.special_name}'! Colaste uma resposta de 2013 com 4000 upvotes "
                    f"e causaste {dmg} de dano certeiro!",
                    color=Colors.CYAN,
                )
            elif player.role_key == "aluviao_ouro":
                dmg = player.atk + atk_buff + random.randint(9, 14)
                enemy_hp = max(0, enemy_hp - dmg)
                healed = player.heal(22)
                player.christmas_spirit += 4
                slow_print(
                    f"  Usaste '{player.special_name}'! Causas {dmg} de dano, recuperas +{healed} HP "
                    "e sobes a moral natalícia!",
                    color=Colors.GREEN,
                )
            else:
                dmg = player.atk + atk_buff + random.randint(18, 26)
                enemy_hp = max(0, enemy_hp - dmg)
                slow_print(
                    f"  Usaste '{player.special_name}'! Prendeste {enemy.name} num loop infinito "
                    f"em Python sem `break` para {dmg} de dano massivo!",
                    color=Colors.YELLOW,
                )

        elif action == "defend":
            defending = True
            c_gain = player.add_caffeine(12)
            slow_print(
                f"  Envolveste-te num bloco `try...except Exception:`! "
                f"Próximo dano reduzido em 65% (+{c_gain} Cafeína).",
                color=Colors.BLUE,
            )

        elif action == "item":
            used, enemy_hp, stunned, buff = _use_item_in_combat(player, enemy, enemy_hp)
            if not used:
                print()
                continue
            if stunned:
                enemy_stunned = True
            if buff > 0:
                atk_buff += buff

        elif action == "meme":
            player.christmas_spirit += 5
            player_line = random.choice(PLAYER_MEME_LINES)
            speak(player.name, player_line, title="Aluvião", color=Colors.WHITE)
            reply = (
                random.choice(enemy.meme_replies)
                if enemy.meme_replies
                else "Pronto, admito que essa até teve alguma piada."
            )
            speak(enemy.name, reply, title=enemy.title, color=enemy.color)
            if random.random() < 0.65:
                enemy_weakened = True
                slow_print(
                    f"  {enemy.name} baixou um bocadinho a guarda! O próximo ataque vai doer menos.",
                    color=Colors.GREEN,
                )
            else:
                slow_print(
                    f"  {enemy.name} manteve a postura firme, mas a moral subiu!",
                    color=Colors.YELLOW,
                )

        elif action == "invoke_seals":
            seals_invoked = True
            total_dmg = 12 + len(player.seals) * 7
            enemy_hp = max(0, enemy_hp - total_dmg)
            healed = player.heal(25)
            player.christmas_spirit += 10
            speak(
                player.name,
                "Eu não cheguei até aqui sozinho! Todos os que encontrei pelo caminho "
                "deram-me o seu voto de confiança!"
                if player.gender == "m"
                else "Eu não cheguei até aqui sozinha! Todos os que encontrei pelo caminho "
                "deram-me o seu voto de confiança!",
                title="Aluvião",
                color=Colors.WHITE,
            )
            slow_print(
                "  ★ INVOCASTE OS SELOS DA FAINA! ★",
                color=Colors.YELLOW + Colors.BOLD,
            )
            if "Selo dos Moços/Moça" in player.seals:
                slow_print(
                    "  • Moço Xuta, Moça Neiis e Moço Cálix mandam força lá do Pátio!",
                    color=Colors.CYAN,
                )
            if "Selo do Marnoto Sid" in player.seals:
                slow_print(
                    "  • Marnoto Sid aparece com o apito e a energia dos Ultratuxes da Taça UA!",
                    color=Colors.YELLOW,
                )
            if "Selo da Salineira Mariana" in player.seals:
                slow_print(
                    "  • Salineira Mariana garante que o teu ataque vai com indentação perfeita!",
                    color=Colors.GREEN,
                )
            if "Selo do Marnoto Barreira" in player.seals:
                slow_print(
                    f"  • Marnoto Barreira ecoa: 'Sois dign{player.sufixo}! Que a minha Firewall vos guarde!'",
                    color=Colors.BLUE,
                )
            if "Autorização do Conselho" in player.seals:
                slow_print(
                    "  • Mestre Rita, Mestre Varela, Mestre Machado e Mestre Panças acenam em aprovação!",
                    color=Colors.MAGENTA,
                )
            slow_print(
                f"  O impacto conjunto causa {total_dmg} de dano e recupera +{healed} HP!",
                color=Colors.GREEN + Colors.BOLD,
            )

        elif action == "chaos_force":
            return "chaos_force"

        elif action == "peace_merge":
            return "merged_peacefully"

        # Verificar vitória imediata
        if enemy_hp <= 0:
            print()
            slow_print(
                f"  🏆 Superaste o desafio de {enemy.name}!",
                color=Colors.GREEN + Colors.BOLD,
            )
            pause()
            return "victory"

        # --- TURNO DO INIMIGO ---
        print()
        if enemy_stunned:
            enemy_stunned = False
            enemy_charging = False
            slow_print(
                f"  💫 {enemy.name} ainda está a tentar decifrar o código que o Claude gerou e perde o turno!",
                color=Colors.MAGENTA,
            )
        elif enemy_charging:
            enemy_charging = False
            raw_dmg = int(enemy.atk * 1.7) + random.randint(0, 4)
            if enemy.is_boss and player.has_taca_ua_scarf():
                raw_dmg = int(raw_dmg * 0.8)
            if enemy_weakened:
                raw_dmg = int(raw_dmg * 0.7)
                enemy_weakened = False
            if defending:
                dmg = max(2, int(raw_dmg * 0.30))
                player.take_damage(dmg)
                counter = random.randint(8, 12)
                enemy_hp = max(0, enemy_hp - counter)
                slow_print(
                    f"  {enemy.name} descarrega '{enemy.charge_move_name}', mas o teu `try...except` "
                    f"apanha a exceção! Só sofres {dmg} de dano e contra-atacas para {counter}!",
                    color=Colors.CYAN,
                )
            else:
                dmg = player.take_damage(raw_dmg)
                slow_print(
                    f"  💥 {enemy.name} acerta em cheio com '{enemy.charge_move_name}'! "
                    f"Sofres {dmg} de dano!",
                    color=Colors.RED,
                )
        else:
            if enemy.charge_move_name and turn % 3 == 2 and enemy_hp > enemy.max_hp * 0.15:
                enemy_charging = True
                slow_print(
                    f"  ⚡ {enemy.name}: {enemy.charge_warning}",
                    color=Colors.YELLOW + Colors.BOLD,
                )
            else:
                move_name, mult = (
                    random.choice(enemy.moves) if enemy.moves else ("Ataque de Trajado", 1.0)
                )
                raw_dmg = int(enemy.atk * mult) + random.randint(-2, 3)
                if enemy.is_boss and player.has_taca_ua_scarf():
                    raw_dmg = int(raw_dmg * 0.8)
                if enemy_weakened:
                    raw_dmg = int(raw_dmg * 0.7)
                    enemy_weakened = False
                if defending:
                    raw_dmg = max(1, int(raw_dmg * 0.35))
                dmg = player.take_damage(raw_dmg)
                slow_print(
                    f"  {enemy.name} usa '{move_name}'! Sofres {dmg} de dano.",
                    color=Colors.RED,
                )

        print()
        if enemy_hp <= 0:
            slow_print(
                f"  🏆 O teu contra-ataque decidiu o duelo! Venceste {enemy.name}!",
                color=Colors.GREEN + Colors.BOLD,
            )
            pause()
            return "victory"

        if player.hp <= 0:
            slow_print(
                "  💀 O teu HP chegou a 0! `RecursionError: maximum recursion depth exceeded`...",
                color=Colors.RED + Colors.BOLD,
            )
            pause()
            return "defeat"

        turn += 1

    return "victory" if enemy_hp <= 0 else "defeat"
