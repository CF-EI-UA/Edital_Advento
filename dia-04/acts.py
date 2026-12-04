"""Os 4 Atos da história, encontros com os 11 Trajados, dívida Fn e os 5 finais."""

import random
import art
from combat import Enemy, run_combat
from player import ROLES, Player
from ui import (
    Colors,
    banner,
    choose,
    clear_screen,
    info_box,
    narrate,
    pause,
    show_hud,
    slow_print,
    snow_transition,
    speak,
)


# ============================================================================
# SISTEMA DE FLEXÕES (Fn) — n = flexões em dívida - 1 (ex: 5 flexões = F4)
# ============================================================================

def pay_flexoes(player: Player, trajado_name: str = "Comissão de Faina") -> None:
    """Obriga o jogador a pagar F0..F9 quando a dívida chega a F9 (10 flexões)."""
    banner(
        "HORA DE PAGAR AS FLEXÕES! (ATINGISTE F9)",
        f"{trajado_name} perdeu a paciência com a tua dívida acumulada!",
        Colors.RED,
    )
    speak(
        trajado_name,
        f"Chega, {player.name}! Já vais em {player.fn_label}! Para o chão "
        "agora mesmo — vais pagar de F0 até F9 sem falhar uma única contagem!",
        title="Cobrança de Faina",
        color=Colors.RED,
    )
    info_box(
        [
            "Para pagar de F0 até F9, escreve exatamente:",
            "  Estou a portar-me mal, lixei-me com F0",
            "  Estou a portar-me mal, lixei-me com F1",
            "  ... até F9!",
        ],
        title="PAGAMENTO DE DÍVIDA Fn",
        color=Colors.YELLOW,
    )

    for i in range(10):
        expected_core = f"estou a portar-me mal, lixei-me com f{i}"
        expected_alt = f"estou a portar-me mal lixei-me com f{i}"
        while True:
            typed = input(
                f"  {Colors.CYAN}[Flexão {i + 1}/10 — F{i}]{Colors.RESET} > "
            ).strip()
            normalized = " ".join(typed.lower().split())
            if normalized in (expected_core, expected_alt):
                break
            slow_print(
                f"  ❌ Enganaste-te na contagem! Escreve: Estou a portar-me mal, lixei-me com F{i}",
                color=Colors.RED,
            )

    player.flexoes_owed = max(0, player.flexoes_owed - 10)
    player.total_flexoes_paid += 10
    # Cansaço nos braços, mas sem matar o jogador
    if player.hp > 10:
        player.take_damage(8)

    print()
    slow_print(
        "  😮‍💨 Flexões pagas de F0 a F9! Braços a tremer (-8 HP), mas a ficha ficou limpa!",
        color=Colors.GREEN + Colors.BOLD,
    )
    if player.flexoes_owed > 0:
        slow_print(
            f"  (Ainda ficaram {player.fn_label} de resto para a próxima...)",
            color=Colors.YELLOW,
        )
    pause()


def add_flexoes(player: Player, count: int, trajado_name: str) -> None:
    """Adiciona flexões à dívida do jogador e dispara pagamento ao atingir F9."""
    player.flexoes_owed += count
    slow_print(
        f"  💪 Dívida atualizada: ficas a dever {player.fn_label}!",
        color=Colors.RED + Colors.BOLD,
    )
    if player.flexoes_owed >= 10:
        pause("Atingiste F9! Prima ENTER para ir para o chão pagar...")
        pay_flexoes(player, trajado_name)


def _combat_with_revert(player: Player, enemy: Enemy) -> str:
    """Corre um combate e oferece `git revert` em caso de derrota."""
    while True:
        result = run_combat(player, enemy)
        if result != "defeat":
            return result

        clear_screen()
        print(art.GAME_OVER_ART)
        narrate(
            f"Caíste perante {enemy.name}. O terminal cospe tracebacks natalícios "
            "por todo o lado, mas o Git ainda te pode safar...",
            color=Colors.RED,
        )
        opt = choose(
            "O que queres fazer?",
            [
                "Correr `git revert HEAD` e tentar este combate de novo",
                "Aceitar a derrota",
            ],
        )
        if opt == 0:
            player.hp = max(player.hp, int(player.max_hp * 0.85))
            player.caffeine = max(player.caffeine, int(player.max_caffeine * 0.85))
            slow_print(
                "  ⏪ `git revert` concluído! Voltaste ao início do combate.",
                color=Colors.CYAN,
            )
            pause()
        else:
            return "defeat"


def create_character() -> Player:
    """Prólogo e criação do Lodo / Lama."""
    clear_screen()
    banner(
        "PRÓLOGO — NOITE DE DEZEMBRO NO DETI",
        "Engenharia Informática • Universidade de Aveiro",
        Colors.GREEN,
    )
    print(art.CHRISTMAS_TREE)
    narrate(
        "Lá fora cai aquela chuva miudinha típica de Aveiro, mas dentro do DETI "
        "alguém decorou um switch de rede com luzes LED a piscar 'NATAL' em binário.\n"
        "A noite ia tranquila até o ecrã principal do departamento rebentar a vermelho:\n"
        "  ERROR: MERGE CONFLICT NATALÍCIO NA BRANCH `main`!\n"
        "O espírito natalício do repositório de Engenharia Informática ficou "
        "bloqueado! Para restaurar a branch `main` antes da meia-noite, vais ter "
        "de atravessar a hierarquia completa da Comissão de Faina:\n"
        "  Moços/Moça  →  Marnotos/Salineira  →  Mestres\n"
        "Só assim vais provar o lema: 'Um curso, uma família, Informática.'"
    )

    g_idx = choose(
        "Antes de avançares, como deves ser tratad@ na Faina?",
        [
            "Masculino — Lodo",
            "Feminino — Lama",
        ],
    )
    gender = "m" if g_idx == 0 else "f"

    role_keys = list(ROLES.keys())
    role_options = [f"{ROLES[k]['name']} — {ROLES[k]['desc']}" for k in role_keys]
    idx = choose("Escolhe o teu perfil de Engenharia Informática:", role_options)
    player = Player.create(gender=gender, role_key=role_keys[idx])

    info_box(
        [
            f"Aluvião: {player.name} ({player.role_name})",
            f"HP: {player.max_hp} | Cafeína: {player.max_caffeine} | Ataque: {player.atk}",
            f"Especial: {player.special_name} ({player.special_cost} Cafeína)",
            "Mochila inicial: 2x Café da Máquina do DETI, 1x Bolo-Rei (sem frutas)",
        ],
        title=f"FICHA DE {player.name.upper()}",
        color=Colors.CYAN,
    )
    pause("Prima ENTER para entrar no Pátio dos Moços/Moça")
    return player


# ============================================================================
# ATO I — O PÁTIO DOS MOÇOS/MOÇA (Moço Xuta, Moça Neiis, Moço Cálix)
# ============================================================================

def act_one(player: Player) -> bool:
    clear_screen()
    snow_transition("ATO I — O Pátio dos Moços/Moça (`git init`)")
    banner(
        "ATO I — O PÁTIO DOS MOÇOS/MOÇA",
        "Moço Xuta • Moça Neiis • Moço Cálix",
        Colors.CYAN,
    )
    show_hud(player)

    narrate(
        "À entrada do departamento, os Moços e a Moça montaram um posto de "
        "controlo com luzes de Natal e uma coluna a alternar músicas da Faina "
        "com clássicos natalícios."
    )

    # --- 1. MOÇO XUTA ---
    player.meet("Moço Xuta")
    speak(
        "Moço Xuta",
        f"Olha quem apareceu! {player.name}, ouvimos dizer que a branch `main` "
        "do Natal foi à vida. Antes de te deixarmos subir para os Marnotos e a "
        "Salineira, tens de mostrar se estás acordad"
        f"{player.sufixo} ou se ainda estás a meio do sono!",
        title="Moço",
        color=Colors.CYAN,
    )

    choice_xuta = choose(
        "Como respondes ao Moço Xuta?",
        [
            "Aceitar um duelo amigável de aquecimento",
            "Contar uma piada de Python e Natal para quebrar o gelo",
            "Meter tudo num `try: pass` e tentar passar de fininho",
        ],
    )

    if choice_xuta == 0:
        xuta_enemy = Enemy(
            name="Moço Xuta",
            title="Moço",
            max_hp=45,
            atk=10,
            moves=[
                ("Chuto para Produção à Sexta-Feira", 1.0),
                ("Erro de Sintaxe Inesperado", 0.9),
                ("Bola de Neve Binária", 1.1),
            ],
            meme_replies=[
                "Haha, essa quase me distraía! Mas continuas a ter de passar por mim!",
                "Boa boca, mas vamos ver se aguentas o próximo turno!",
            ],
            color=Colors.CYAN,
        )
        res = _combat_with_revert(player, xuta_enemy)
        if res == "defeat":
            return False
        player.respect += 12
        player.christmas_spirit += 5
        player.add_item("sticker_ultratuxes", 1)
        speak(
            "Moço Xuta",
            "É assim mesmo, boa atitude! Toma lá este Sticker da Taça UA "
            "(Ultratuxes) — guarda-o bem, lá em cima ainda te vai dar jeito.",
            title="Moço",
            color=Colors.CYAN,
        )
        slow_print(
            "  🎁 Recebeste: Sticker da Taça UA (Ultratuxes)!",
            color=Colors.GREEN,
        )
    elif choice_xuta == 1:
        speak(
            player.name,
            "Porque é que o Pai Natal só programa em Python? "
            "Porque já está farto de chavetas na chaminé!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.christmas_spirit += 14
        player.respect += 5
        player.add_item("cafe", 1)
        speak(
            "Moço Xuta",
            "...Epá, essa foi tão má que deu a volta completa e ficou boa! "
            "Toma lá um café da máquina e segue caminho.",
            title="Moço",
            color=Colors.CYAN,
        )
        slow_print(
            "  🎁 Recebeste: 1x Café da Máquina do DETI!",
            color=Colors.GREEN,
        )
    else:
        speak(
            player.name,
            "`try: passar_sem_ninguem_ver()` ... `except: pass`!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.chaos += 12
        player.respect = max(0, player.respect - 5)
        speak(
            "Moço Xuta",
            f"Ei, {player.name}! Achas mesmo que um `try: pass` te safa aqui? "
            "Apanhad"
            f"{player.sufixo}! Já vais começar a acumular flexões na conta!",
            title="Moço",
            color=Colors.YELLOW,
        )
        add_flexoes(player, 3, "Moço Xuta")

    pause()

    # --- 2. MOÇA NEIIS ---
    player.meet("Moça Neiis")
    speak(
        "Moça Neiis",
        f"Calma aí, {player.name}, não passas sem falar comigo! Quero ver se "
        "lês mesmo as coisas até ao fim. Duas perguntas rápidas — e olha que "
        "cada erro aqui se paga!",
        title="Moça",
        color=Colors.MAGENTA,
    )

    score_neiis = 0
    q1 = choose(
        "Pergunta 1 da Moça Neiis: O que NUNCA deves correr no servidor do Natal?",
        [
            "`git status`",
            "`sudo rm -rf /natal/*`",
            "`python3 -m http.server`",
        ],
    )
    if q1 == 1:
        score_neiis += 1
        slow_print("  ✅ Certo! Apagar o Natal inteiro com `rm -rf` era logo desastre!", color=Colors.GREEN)
    else:
        player.take_damage(10)
        speak(
            "Moça Neiis",
            "Ai não... era `sudo rm -rf /natal/*`! O servidor até tremeu só de "
            "ouvir isso. Toma lá que já levas com a primeira conta!",
            title="Moça",
            color=Colors.RED,
        )
        slow_print("  💥 Perdeste 10 HP!", color=Colors.RED)
        add_flexoes(player, 2, "Moça Neiis")

    print()
    q2 = choose(
        "Pergunta 2 da Moça Neiis: Qual é a desculpa clássica de um aluno de EI quando a demo falha?",
        [
            "'Na minha máquina funcionava!'",
            "'A culpa é do compilador quântico!'",
            "'Vou já reescrever tudo em binário!'",
        ],
    )
    if q2 == 0:
        score_neiis += 1
        slow_print("  ✅ Clássico imortal! 'Na minha máquina funcionava!' nunca desilude.", color=Colors.GREEN)
    else:
        player.take_damage(10)
        speak(
            "Moça Neiis",
            "Falhaste outra! Nada bate o eterno 'Na minha máquina funcionava!'. "
            "Mais umas para a tua conta de flexões!",
            title="Moça",
            color=Colors.RED,
        )
        slow_print("  💥 Perdeste 10 HP!", color=Colors.RED)
        add_flexoes(player, 2, "Moça Neiis")
    print()

    if score_neiis == 2:
        player.respect += 12
        player.add_item("prompt_claude", 1)
        player.flags["has_sid_tip"] = True
        speak(
            "Moça Neiis",
            "2 em 2, impecável! Toma este 'Prompt de Emergência do Claude' — "
            "guarda-o para quando um bug ou um Trajado te der dores de cabeça.\n"
            "E fica com uma dica: o Marnoto Sid adora a Taça UA. Se tocares "
            "nesse assunto lá em cima, pode correr-te muito bem!",
            title="Moça",
            color=Colors.MAGENTA,
        )
        slow_print(
            "  🎁 Recebeste: Prompt de Emergência do Claude + Dica sobre o Marnoto Sid!",
            color=Colors.GREEN,
        )
    elif score_neiis == 1:
        player.respect += 4
        player.add_item("prompt_claude", 1)
        speak(
            "Moça Neiis",
            "Passaste à rasca com 1 em 2! Como já pagaste pelo erro, deixo-te "
            "levar na mesma este 'Prompt de Emergência do Claude' — mas da "
            "próxima lê com mais atenção!",
            title="Moça",
            color=Colors.MAGENTA,
        )
        slow_print(
            "  🎁 Recebeste: Prompt de Emergência do Claude!",
            color=Colors.GREEN,
        )
    else:
        speak(
            "Moça Neiis",
            "Zero em dois, a sério?! Não levas prémio nenhum — segue mas é "
            "caminho antes que aumentes ainda mais a dívida!",
            title="Moça",
            color=Colors.MAGENTA,
        )

    pause()

    # --- 3. MOÇO CÁLIX ---
    player.meet("Moço Cálix")
    speak(
        "Moço Cálix",
        f"Boas, {player.name}! Olha ali para o banco do lado: um colega teu "
        "ficou com 2% de bateria, zero cafeína e o VS Code encravado mesmo "
        "antes de conseguir guardar o trabalho. O que vais fazer?",
        title="Moço",
        color=Colors.GREEN,
    )

    choice_calix = choose(
        "O que respondes ao Moço Cálix?",
        [
            "Partilhar cafeína e emprestar-lhe o teu carregador",
            "Dizer 'isso é problema de hardware, abre um ticket' e seguir",
        ],
    )

    if choice_calix == 0:
        speak(
            player.name,
            "Deixa comigo! Toma o meu carregador e um bocado de café — ninguém "
            "fica para trás hoje!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.add_caffeine(-10)
        player.christmas_spirit += 15
        player.respect += 10
        player.add_seal("Selo dos Moços/Moça")
        player.add_item("bolo_rei", 1)
        player.flags["helped_calix_friend"] = True
        speak(
            "Moço Cálix",
            "É mesmo isso! 'Um curso, uma família, Informática' vê-se nestas "
            "pequenas coisas. Ficas com o Selo dos Moços/Moça e leva este "
            "Bolo-Rei (sem frutas cristalizadas, claro)!",
            title="Moço",
            color=Colors.GREEN,
        )
        slow_print(
            "  🏅 Obtiveste: SELO DOS MOÇOS/MOÇA + 1x Bolo-Rei! (-10 Cafeína)",
            color=Colors.YELLOW + Colors.BOLD,
        )
    else:
        speak(
            player.name,
            "Isso é problema de hardware... abre um ticket no suporte!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.chaos += 15
        player.flags["helped_calix_friend"] = False
        speak(
            "Moço Cálix",
            "Abrir um ticket?! Que frieza... O Selo fica aqui comigo e ainda "
            "vais somar flexões pela falta de camaradagem!",
            title="Moço",
            color=Colors.YELLOW,
        )
        add_flexoes(player, 3, "Moço Cálix")

    pause()

    # --- ESCOLHA DE ROTA PARA O ATO II (IMPREVISÍVEL) ---
    route = choose(
        "Há duas formas de subir para o piso dos Marnotos e da Salineira. Qual escolhes?",
        [
            "Subir pela escadaria principal do DETI",
            "Ir pelo atalho do Makers",
        ],
    )
    if route == 0:
        player.respect += 5
        player.flags["used_makers_shortcut"] = False
        narrate(
            "Subiste pelas escadas principais com postura direita. Os Trajados "
            "lá em cima reparam na tua atitude calma e respeitosa.",
            color=Colors.GREEN,
        )
    else:
        player.chaos += 10
        player.flags["used_makers_shortcut"] = True
        if random.random() < 0.65:
            special_item = (
                "prompt_claude"
                if player.has_item("sticker_ultratuxes")
                else "sticker_ultratuxes"
            )
            special_label = (
                "Prompt de Emergência do Claude"
                if special_item == "prompt_claude"
                else "Sticker da Taça UA (Ultratuxes)"
            )
            player.add_item(special_item, 1)
            narrate(
                "Esgueiraste-te pelo atalho do Makers entre impressoras 3D, "
                "ferros de soldar e caixas de componentes! Numa bancada "
                f"encontraste um item especial: {special_label}! Mas ao sair "
                "esbarraste numa caixa de parafusos e fizeste um barulhão!",
                color=Colors.YELLOW,
            )
            slow_print(
                f"  🎁 Encontraste no Makers: {special_label}!",
                color=Colors.GREEN,
            )
        else:
            narrate(
                "Esgueiraste-te pelo atalho do Makers entre impressoras 3D e "
                "cabos espalhados. Procuraste pelas bancadas mas hoje não havia "
                "nada de especial — e ainda mandaste uma caixa de parafusos ao chão!",
                color=Colors.YELLOW,
            )
        add_flexoes(player, 2, "Makers")

    pause("Prima ENTER para avançar para o piso seguinte")
    return True


# ============================================================================
# ATO II — AS SALINAS DO CÓDIGO (Marnoto Sid, Salineira Mariana, Marnoto Barreira)
# ============================================================================

def _encounter_sid(player: Player) -> bool:
    player.meet("Marnoto Sid")
    clear_screen()
    print(art.TACA_UA_ART)
    speak(
        "Marnoto Sid",
        "PIIIIII! (som de apito a ecoar pelo corredor)\n"
        f"Atenção, {player.name}! Eu sou o Marnoto Sid. Antes de te dar o meu "
        "Selo, quero ver se tens raça e espírito de curso — daqueles que se "
        "vêem nas noites grandes no pavilhão!",
        title="Marnoto",
        color=Colors.YELLOW,
    )

    has_sticker = player.has_item("sticker_ultratuxes")
    if has_sticker:
        player.flags["showed_ultratuxes"] = True
        player.christmas_spirit += 8
        player.respect += 8
        speak(
            "Marnoto Sid",
            "ESPERA AÍ!! Isso no teu bolso é um Sticker dos Ultratuxes da Taça UA?! "
            "Espectáculo!! Assim já falamos a mesma língua — malta com orgulho "
            "nos Ultratuxes tem sempre lugar garantido na bancada!",
            title="Marnoto",
            color=Colors.YELLOW,
        )
        slow_print(
            "  ★ O Marnoto Sid ficou super bem disposto ao ver o Sticker dos Ultratuxes!",
            color=Colors.CYAN + Colors.BOLD,
        )

    can_penalty = (
        has_sticker
        or bool(player.flags.get("has_sid_tip"))
        or player.christmas_spirit >= 25
    )

    options = [
        "Aceitar o desafio direto no corredor",
    ]
    if can_penalty:
        options.append(
            "Puxar conversa sobre a Taça UA e propor decidir isto num penálti improvisado"
        )

    choice = choose("Como vais lidar com o Marnoto Sid?", options)

    if choice == 0:
        sid_enemy = Enemy(
            name="Marnoto Sid",
            title="Marnoto",
            max_hp=60,
            atk=13,
            moves=[
                ("Remate nos Descontos da Taça UA", 1.15),
                ("Cântico da Claque dos Ultratuxes", 0.95),
                ("Contra-Ataque Relâmpago", 1.05),
                ("Pressão Alta no Corredor", 1.0),
                ("Apito Ensurdecedor", 0.9),
            ],
            mid_fight_line=(
                "Tempo técnico! Até te aguentas bem, mas agora entramos na "
                "segunda parte — toca a subir o ritmo!"
            ),
            charge_move_name="Bomba de Meio-Campo da Taça UA!",
            charge_warning="O Marnoto Sid ajeita o cachecol da UA e prepara um remate forte!",
            meme_replies=[
                "Haha, essa esteve bem! Mas olha que amanhã há jogo da Taça UA, vê lá se apareces!",
                "Boa disposição não te falta, mas vamos ver se segues o ritmo!",
            ],
            color=Colors.YELLOW,
        )
        res = _combat_with_revert(player, sid_enemy)
        if res == "defeat":
            return False
        player.respect += 14
        player.christmas_spirit += 8
        speak(
            "Marnoto Sid",
            "Bom jogo! Mostraste garra até ao apito final. Leva o meu Selo e "
            "este Cachecol da Taça UA — os Mestres lá em cima batem forte, isto "
            "vai dar-te moral extra!",
            title="Marnoto",
            color=Colors.YELLOW,
        )
    else:
        speak(
            player.name,
            "Marnoto Sid, em vez de andarmos aqui às turras, que tal resolvermos "
            "isto à maneira da Taça UA? Um penálti decisivo aqui no corredor!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        narrate(
            "Os olhos do Marnoto Sid brilham logo! Ele faz uma bola improvisada "
            "com fita-cola e coloca-se entre duas cadeiras como guarda-redes.",
            color=Colors.CYAN,
        )
        speak(
            "Marnoto Sid",
            "Adoro a ideia! Minuto 90 no pavilhão. Mostra o que vales!",
            title="Marnoto",
            color=Colors.YELLOW,
        )
        shot = choose("Para onde rematas?", ["Esquerda", "Centro", "Direita"])
        keeper = random.randint(0, 2)
        dirs = ["Esquerda", "Centro", "Direita"]
        slow_print(
            f"  ⚽ Remataste para {dirs[shot]}... e o Marnoto Sid atirou-se para {dirs[keeper]}!",
            color=Colors.BOLD + Colors.WHITE,
        )
        if shot != keeper:
            player.respect += 15
            player.christmas_spirit += 15
            slow_print(
                "  🎉 GOOOOOLO!! Os Ultratuxes iam abaixo se vissem isto!",
                color=Colors.GREEN + Colors.BOLD,
            )
            speak(
                "Marnoto Sid",
                "Golaço! Nem cheirei a bola! Leva o meu Selo e este Cachecol da "
                "Taça UA — mereceste!",
                title="Marnoto",
                color=Colors.YELLOW,
            )
        else:
            player.respect += 10
            player.christmas_spirit += 8
            slow_print("  🧤 DEFESAÇA DO MARNOTO SID!", color=Colors.YELLOW + Colors.BOLD)
            speak(
                "Marnoto Sid",
                "Hahaha, lida como um livro! Mas gostei da coragem e do espírito "
                "da Taça UA. Leva o Selo e o Cachecol na mesma!",
                title="Marnoto",
                color=Colors.YELLOW,
            )

    player.add_seal("Selo do Marnoto Sid")
    player.flags["has_cachecol_taca_ua"] = True
    slow_print(
        "  🏅 Obtiveste: SELO DO MARNOTO SID + Cachecol da Taça UA (-20% dano contra Mestres)!",
        color=Colors.YELLOW + Colors.BOLD,
    )
    pause()
    return True


def _encounter_mariana(player: Player) -> bool:
    player.meet("Salineira Mariana")
    clear_screen()
    speak(
        "Salineira Mariana",
        f"Olha, {player.name}, ainda bem que passaste aqui. Alguém meteu este "
        "script de Natal no repositório e agora a consola está a spammar "
        "'Grinch' sem parar. Dá-me uma mão nisto se quiseres o meu Selo.",
        title="Salineira",
        color=Colors.GREEN,
    )

    info_box(
        [
            "1 | def celebrar_natal():",
            "2 |     natal = True",
            "3 |     while natal == False:",
            "4 |         print('Um curso, uma família, Informática!')",
            "5 |     return 'Grinch roubou o commit!'",
        ],
        title="natal_partido.py",
        color=Colors.CYAN,
    )

    options = [
        "Sugerir trocar a linha 3 por `if natal:` e corrigir em conjunto",
        "Comentar 'Na minha máquina funciona' e fechar a Issue",
    ]
    has_claude = player.has_item("prompt_claude")
    if has_claude:
        options.append("Usar o 'Prompt de Emergência do Claude' para resolver o ficheiro")

    choice = choose("O que fazes diante do portátil da Salineira Mariana?", options)

    if choice == 0:
        speak(
            player.name,
            "Aquele `while natal == False` nunca entra porque `natal` é `True`! "
            "Se trocarmos por `if natal:` e devolvermos a mensagem certa, fica logo resolvido.",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.respect += 12
        player.christmas_spirit += 15
        player.add_seal("Selo da Salineira Mariana")
        player.heal(15)
        speak(
            "Salineira Mariana",
            "Olha, certinho e sem complicar. Assim dá gosto trabalhar! "
            "Toma o meu Selo e respira um bocado antes de seguires.",
            title="Salineira",
            color=Colors.GREEN,
        )
        slow_print(
            "  🏅 Obtiveste: SELO DA SALINEIRA MARIANA! (+15 HP)",
            color=Colors.YELLOW + Colors.BOLD,
        )
    elif choice == 2 and has_claude:
        player.consume_item("prompt_claude")
        player.respect += 10
        player.christmas_spirit += 18
        player.add_seal("Selo da Salineira Mariana")
        speak(
            player.name,
            "Deixa cá ver... vou colar estas cinco linhas no meu Prompt de "
            "Emergência do Claude só para ver o que ele sugere.",
            title="Aluvião",
            color=Colors.WHITE,
        )
        narrate(
            "Dois segundos depois, o ecrã enche-se de código: o Claude gerou "
            "420 linhas com 'EnterpriseChristmasFactory', Docker Compose e uma "
            "tese de mestrado a explicar porquê.",
            color=Colors.MAGENTA,
        )
        speak(
            "Salineira Mariana",
            "Espera lá... pediste ao Claude para corrigir um `while` de cinco "
            "linhas e ele montou um microserviço inteiro com Docker?! Que exagero "
            "pegado... mas pronto, ao menos parou o Grinch. Toma lá o meu Selo!",
            title="Salineira",
            color=Colors.GREEN,
        )
        slow_print(
            "  🏅 Obtiveste: SELO DA SALINEIRA MARIANA!",
            color=Colors.YELLOW + Colors.BOLD,
        )
    else:
        speak(
            player.name,
            "Epá, na minha máquina funcionava perfeitamente... vou fechar a Issue.",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.chaos += 15
        speak(
            "Salineira Mariana",
            "Fechaste a Issue com 'na minha máquina funciona'?! Ah pois, vais "
            "já aprender a ter calma com o Git — e levas flexões em cima!",
            title="Salineira",
            color=Colors.RED,
        )
        add_flexoes(player, 4, "Salineira Mariana")
        mariana_enemy = Enemy(
            name="Salineira Mariana",
            title="Salineira",
            max_hp=55,
            atk=11,
            moves=[
                ("IndentationError Crítico", 1.0),
                ("Review com 47 Comentários", 1.1),
                ("Sermão de Boas Práticas", 0.95),
            ],
            meme_replies=[
                "Pronto, vá, desculpa meio aceite... mas não voltes a fechar Issues sem testar!",
            ],
            color=Colors.GREEN,
        )
        res = _combat_with_revert(player, mariana_enemy)
        if res == "defeat":
            return False
        player.add_seal("Selo da Salineira Mariana")
        slow_print(
            "  🏅 Sobreviveste à revisão e ganhaste o SELO DA SALINEIRA MARIANA!",
            color=Colors.YELLOW,
        )

    pause()
    return True


def _encounter_barreira(player: Player) -> bool:
    player.meet("Marnoto Barreira")
    clear_screen()
    print(art.FIREWALL_ART)
    speak(
        "Marnoto Barreira",
        f"ALTO LÁ, {player.name.upper()}! Estais ciente de que sois apenas um "
        "mortal perante a minha Firewall? Ninguém atravessa estes portões rumo "
        "aos Mestres sem que proveis o vosso valor!\n"
        "Dizei-me: que ousais vós fazer agora?",
        title="Marnoto",
        color=Colors.BLUE,
    )

    options = [
        "Enfrentar o Marnoto Barreira em combate",
        "Tentar resolver isto pela astúcia com uma pergunta técnica",
    ]
    has_bolo = player.has_item("bolo_rei")
    if has_bolo:
        options.append("Oferecer-lhe uma fatia de Bolo-Rei (sem frutas cristalizadas)")

    choice = choose("Como vais tentar passar pelo Marnoto Barreira?", options)

    if choice == 0:
        barreira_enemy = Enemy(
            name="Marnoto Barreira",
            title="Marnoto",
            max_hp=72,
            atk=14,
            moves=[
                ("Bloqueio de Porta 80", 1.0),
                ("Muralha de Sal de Aveiro", 1.05),
                ("Pacote Descartado (`DROP`)", 0.95),
            ],
            mid_fight_line=(
                "Hmph! Sois deveras teimos"
                f"{player.sufixo}, mas a minha muralha ainda não cedeu!"
            ),
            charge_move_name="Erro 403 — VÓS NÃO PASSAREIS!",
            charge_warning="'Preparai-vos! Ousais enfrentar a minha regra suprema?!'",
            meme_replies=[
                "'Estais a tentar distrair-me com graças informáticas?! Confesso que sois audaz!'",
                "'Vosso humor é digno de registo, porém a minha guarda permanece firme!'",
            ],
            color=Colors.BLUE,
        )
        res = _combat_with_revert(player, barreira_enemy)
        if res == "defeat":
            return False
        player.respect += 15
        speak(
            "Marnoto Barreira",
            f"Esplêndido! Sois mais resiliente do que aparentais! Estais "
            f"autorizad{player.sufixo} a cruzar os portões. Recebei o meu Selo!",
            title="Marnoto",
            color=Colors.BLUE,
        )
    elif choice == 1:
        speak(
            player.name,
            "Marnoto Barreira, podemos resolver isto à maneira de Engenharia "
            "Informática — lance-me um desafio técnico!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        speak(
            "Marnoto Barreira",
            "Ah! Sois adepto da astúcia em vez da força bruta? Pois bem, respondei "
            "com acerto: que comando Git vos permite descobrir quem escreveu aquela "
            "linha de código cheia de erros?",
            title="Marnoto",
            color=Colors.BLUE,
        )
        ans = choose(
            "Responde ao Marnoto Barreira:",
            [
                "`git blame`",
                "`git cry`",
                "`git pray`",
            ],
        )
        if ans == 0:
            player.respect += 14
            player.christmas_spirit += 6
            speak(
                "Marnoto Barreira",
                "Correto! Estais deveras bem preparad"
                f"{player.sufixo}! O `git log` e o `git blame` jamais se esquecem. "
                "Abro-vos a passagem e concedo-vos o meu Selo!",
                title="Marnoto",
                color=Colors.BLUE,
            )
        else:
            player.take_damage(12)
            player.respect += 4
            speak(
                "Marnoto Barreira",
                "Ai, que pena! Embora `git cry` dê jeito em época de entregas, "
                "a resposta era `git blame`! Somais flexões à vossa conta, mas "
                "pela tentativa honesta deixo-vos levar o meu Selo.",
                title="Marnoto",
                color=Colors.BLUE,
            )
            slow_print("  💥 Perdeste 12 HP!", color=Colors.RED)
            add_flexoes(player, 2, "Marnoto Barreira")
    else:
        player.consume_item("bolo_rei")
        player.christmas_spirit += 18
        player.respect += 8
        speak(
            player.name,
            "Marnoto Barreira, com este frio todo não aceita uma fatia de "
            "Bolo-Rei? Prometo que não tem frutas cristalizadas!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        speak(
            "Marnoto Barreira",
            "ORA POIS! Estais vós a tentar subornar um Marnoto com Bolo-Rei?! "
            "Que atrevimento... ...Espera: dissestes mesmo que NÃO TEM frutas "
            "cristalizadas?\n"
            "Hmm... já que sois tão generos"
            f"{player.sufixo} e o espírito natalício prevalece, abrirei uma "
            "exceção na Firewall! Levai o meu Selo e ide em paz!",
            title="Marnoto",
            color=Colors.BLUE,
        )

    player.add_seal("Selo do Marnoto Barreira")
    slow_print(
        "  🏅 Obtiveste: SELO DO MARNOTO BARREIRA!",
        color=Colors.YELLOW + Colors.BOLD,
    )
    pause()
    return True


def act_two(player: Player) -> bool:
    clear_screen()
    snow_transition("ATO II — As Salinas do Código (`git merge`)")
    banner(
        "ATO II — AS SALINAS DO CÓDIGO",
        "Marnoto Sid • Salineira Mariana • Marnoto Barreira",
        Colors.YELLOW,
    )
    narrate(
        "No piso seguinte, o corredor brilha entre cristais de sal de Aveiro e "
        "linhas de código a flutuar no ar. Para avançares até aos Mestres, "
        "precisas de pelo menos 2 dos 3 Selos — ou podes tentar conquistar os 3."
    )

    visited = set()
    while True:
        show_hud(player)
        options = []
        keys = []

        if "sid" not in visited:
            options.append("Falar com o Marnoto Sid (ouve-se um apito vindo do corredor)")
            keys.append("sid")
        if "mariana" not in visited:
            options.append("Falar com a Salineira Mariana (está a olhar para um portátil a dar erro)")
            keys.append("mariana")
        if "barreira" not in visited:
            options.append("Falar com o Marnoto Barreira (está de braços cruzados à frente do portão)")
            keys.append("barreira")

        if len(visited) >= 2:
            if len(visited) == 3:
                slow_print(
                    "  🌟 Conquistaste os 3 Selos dos Marnotos e da Salineira! "
                    "O portão para os Mestres abriu-se de par em par!",
                    color=Colors.GREEN + Colors.BOLD,
                )
                player.respect += 5
                player.flags["all_act2_seals"] = True
                pause("Prima ENTER para avançar para o Conselho dos Mestres")
                return True
            options.append("Seguir já para os Mestres sem visitar o último Trajado")
            keys.append("advance")

        idx = choose("Quem vais abordar agora?", options)
        action = keys[idx]

        if action == "advance":
            narrate(
                "Decides não perder mais tempo e segues direto para o piso dos "
                "Mestres com 2 selos no bolso.",
                color=Colors.YELLOW,
            )
            pause()
            return True

        if action == "sid":
            if not _encounter_sid(player):
                return False
            visited.add("sid")
        elif action == "mariana":
            if not _encounter_mariana(player):
                return False
            visited.add("mariana")
        elif action == "barreira":
            if not _encounter_barreira(player):
                return False
            visited.add("barreira")


# ============================================================================
# ATO III — O CONSELHO DOS MESTRES (Rita, Varela, Machado, Panças)
# ============================================================================

def _wing_north(player: Player) -> bool:
    """Ala Norte: Mestre Rita + Mestre Varela, depois encontro rápido com Machado & Panças."""
    player.flags["ala_chosen"] = "norte"
    clear_screen()
    banner("ALA NORTE — MESTRE RITA & MESTRE VARELA", "Auditoria e Pressão", Colors.MAGENTA)

    # --- MESTRE RITA ---
    player.meet("Mestre Rita")
    speak(
        "Mestre Rita",
        f"Senta-te, {player.name}. Antes de ires ter com o Mestre Roldão, eu "
        "faço sempre uma revisão ao `git log`. Vamos lá ver o que andaste a fazer...",
        title="Mestre",
        color=Colors.MAGENTA,
    )

    log_comments = []
    if player.flags.get("helped_calix_friend"):
        log_comments.append("• Ajudaste o colega sem bateria junto do Moço Cálix — muito bem!")
    else:
        log_comments.append("• Ignoraste o colega sem bateria no Pátio... está no log!")
    if player.flags.get("used_makers_shortcut"):
        log_comments.append("• Foste pelo atalho do Makers e fizeste barulho nas bancadas!")
    if player.flags.get("showed_ultratuxes"):
        log_comments.append("• Apareceste com o Sticker dos Ultratuxes à frente do Marnoto Sid.")
    if player.flexoes_owed > 0:
        log_comments.append(f"• Ainda tens {player.fn_label} em dívida pendente.")
    if not log_comments:
        log_comments.append("• Percurso limpo e direto até aqui.")

    info_box(log_comments, title="AUDITORIA `git log` — MESTRE RITA", color=Colors.CYAN)

    speak(
        "Mestre Rita",
        "Agora diz-me uma coisa: faltam dez minutos para a meia-noite. O código "
        "já funciona, mas alguém teve uma ideia brilhante para reescrever metade "
        "do projeto de raiz. O que decides?",
        title="Mestre",
        color=Colors.MAGENTA,
    )
    q_rita = choose(
        "O que respondes à Mestre Rita?",
        [
            "Guardar já a versão estável num commit e testar a ideia numa branch à parte",
            "Apagar tudo às 23h50 e confiar que vai funcionar à primeira",
        ],
    )
    if q_rita == 0:
        speak(
            player.name,
            "Primeiro faço commit da versão que funciona; depois logo se testa "
            "numa branch nova sem estragar o que já está seguro!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.respect += 14
        player.christmas_spirit += 8
        player.add_item("cafe", 1)
        speak(
            "Mestre Rita",
            "Finalmente alguém com juízo! Toma lá um Café antes de ires falar "
            "com o Mestre Varela.",
            title="Mestre",
            color=Colors.MAGENTA,
        )
        slow_print("  🎁 Recebeste: 1x Café da Máquina do DETI!", color=Colors.GREEN)
    else:
        speak(
            player.name,
            "Quem não arrisca não petisca! Apago tudo às 23h50 e rezo!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.chaos += 12
        speak(
            "Mestre Rita",
            "Às 23h50?! Isso nem tem nome... Soma mais umas flexões à conta e "
            "boa sorte com o Mestre Varela!",
            title="Mestre",
            color=Colors.RED,
        )
        add_flexoes(player, 3, "Mestre Rita")

    pause()

    # --- MESTRE VARELA ---
    player.meet("Mestre Varela")
    speak(
        "Mestre Varela",
        "Muito bem, passaste pela Mestre Rita. Comigo é na prática: vamos "
        "correr um teste de pressão em tempo real. Prepara o teu `try...except`!",
        title="Mestre",
        color=Colors.CYAN,
    )
    varela_enemy = Enemy(
        name="Mestre Varela",
        title="Mestre",
        max_hp=82,
        atk=15,
        moves=[
            ("99 Avisos no Terminal", 1.0),
            ("Timeout no Servidor de Testes", 1.1),
            ("Refactor de Última Hora", 0.95),
        ],
        mid_fight_line="Aguentas-te melhor do que eu pensava! Vamos subir a carga!",
        charge_move_name="Teste Surpresa às 23h59!",
        charge_warning="O Mestre Varela abre o cronómetro e prepara um Teste Surpresa!",
        meme_replies=[
            "Haha, 'é rápido se a lista só tiver 1 elemento'! Boa tentativa!",
            "Gosto do bom humor sob pressão!",
        ],
        color=Colors.CYAN,
        is_boss=True,
    )
    res = _combat_with_revert(player, varela_enemy)
    if res == "defeat":
        return False

    player.respect += 12
    player.heal(25)
    speak(
        "Mestre Varela",
        "Passaste no teste de pressão! Recupera o fôlego porque ainda te "
        "cruzas com os outros dois Mestres antes do Mestre Roldão.",
        title="Mestre",
        color=Colors.CYAN,
    )
    slow_print("  💚 Recuperaste +25 HP!", color=Colors.GREEN)
    pause()

    # --- ENCONTRO RELÂMPAGO: MESTRE MACHADO & MESTRE PANÇAS ---
    player.meet("Mestre Machado")
    player.meet("Mestre Panças")
    banner("À PORTA DO TRONO", "Mestre Machado & Mestre Panças cruzam-se contigo!", Colors.YELLOW)
    speak(
        "Mestre Machado",
        f"Então foste pela Ala Norte para fugir ao meu `git reset --hard`, "
        f"{player.name}? Calma, o Mestre Varela já disse que te aguentaste bem.",
        title="Mestre",
        color=Colors.RED,
    )
    speak(
        "Mestre Panças",
        "Antes de entrares para falar com o Mestre Roldão, responde só a uma "
        "coisa: o que é que trazias para a Ceia de Natal do DETI?",
        title="Mestre",
        color=Colors.GREEN,
    )
    ceia = choose(
        "O que respondes?",
        [
            "Rabanadas, Bolo-Rei e comida a mais para não faltar a ninguém",
            "Um servidor Linux a ferver a 95ºC para aquecer a sala",
        ],
    )
    if ceia == 0:
        speak(
            player.name,
            "Rabanadas e Bolo-Rei com fartura — Natal em Informática tem de ter mesa cheia!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.christmas_spirit += 15
        player.add_item("bolo_rei", 1)
        speak(
            "Mestre Panças",
            "Assim é que se fala! Toma lá um Bolo-Rei extra para o que aí vem.",
            title="Mestre",
            color=Colors.GREEN,
        )
        slow_print("  🎁 Recebeste: 1x Bolo-Rei!", color=Colors.GREEN)
    else:
        speak(
            player.name,
            "Um servidor Linux a correr a 95 graus — resolve logo o frio do DETI!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.christmas_spirit += 10
        player.add_caffeine(15)
        speak(
            "Mestre Machado",
            "Hahaha! Eficiência térmica de topo! Vá, segue com energia!",
            title="Mestre",
            color=Colors.RED,
        )
        slow_print("  ☕ Recuperaste +15 Cafeína!", color=Colors.CYAN)
    return True


def _wing_south(player: Player) -> bool:
    """Ala Sul: Mestre Machado + Mestre Panças, depois encontro rápido com Rita & Varela."""
    player.flags["ala_chosen"] = "sul"
    clear_screen()
    banner("ALA SUL — MESTRE MACHADO & MESTRE PANÇAS", "Coragem e Espírito da Ceia", Colors.RED)

    # --- MESTRE MACHADO ---
    player.meet("Mestre Machado")
    speak(
        "Mestre Machado",
        f"Bem-vind{player.sufixo} à Ala Sul, {player.name}! Aqui não há código "
        "esparguete que sobreviva. Se aguentares o meu `git reset --hard`, "
        "estás pront"
        f"{player.sufixo} para enfrentar o Mestre Roldão!",
        title="Mestre",
        color=Colors.RED,
    )
    machado_enemy = Enemy(
        name="Mestre Machado",
        title="Mestre",
        max_hp=88,
        atk=16,
        moves=[
            ("Golpe de Machado no Código Esparguete", 1.1),
            ("Corte de Semestre", 1.0),
            ("Refatoração Brutal", 0.95),
        ],
        mid_fight_line="Nada mau! Aguentaste o primeiro corte — vamos ver se aguentas o resto!",
        charge_move_name="GOLPE SUPREMO: `git reset --hard`!",
        charge_warning="O Mestre Machado prepara um golpe devastador de `git reset --hard`!",
        meme_replies=[
            "Haha, 'não é um bug, é feature de Natal' — quase me apanhavas!",
            "Coragem não te falta, admito!",
        ],
        color=Colors.RED,
        is_boss=True,
    )
    res = _combat_with_revert(player, machado_enemy)
    if res == "defeat":
        return False

    player.respect += 15
    speak(
        "Mestre Machado",
        "Brutal! Aguentaste o corte sem ir abaixo! Fala agora com o Mestre "
        "Panças ali ao lado para recuperares o fôlego.",
        title="Mestre",
        color=Colors.RED,
    )
    pause()

    # --- MESTRE PANÇAS ---
    player.meet("Mestre Panças")
    speak(
        "Mestre Panças",
        f"Chega cá, {player.name}! Depois do Mestre Machado precisas é de "
        "abrandar um bocado. Diz-me lá com sinceridade: qual é o verdadeiro "
        "segredo para sobreviver a dezembro em Engenharia Informática?",
        title="Mestre",
        color=Colors.GREEN,
    )
    q_pancas = choose(
        "O que respondes ao Mestre Panças?",
        [
            "Jantar com o curso, rir dos bugs juntos e não deixar ninguém para trás",
            "Viver exclusivamente de café da máquina e fé no Python",
        ],
    )
    if q_pancas == 0:
        speak(
            player.name,
            "Juntar a malta toda, rir dos bugs que aparecem à última hora e "
            "ninguém ficar para trás!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.christmas_spirit += 20
        player.respect += 8
        player.heal(player.max_hp)
        player.add_item("bolo_rei", 1)
        speak(
            "Mestre Panças",
            "É mesmo isso! Come lá uma rabanada para recuperares as forças e "
            "leva este Bolo-Rei na mochila antes de subires!",
            title="Mestre",
            color=Colors.GREEN,
        )
        slow_print("  💚 HP restaurado a 100% + 1x Bolo-Rei!", color=Colors.GREEN)
    else:
        speak(
            player.name,
            "Vou ser honest"
            f"{player.sufixo}: café da máquina em veia direta e fé no interpretador!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.christmas_spirit += 10
        player.add_caffeine(player.max_caffeine)
        player.heal(35)
        player.add_item("bolo_rei", 1)
        speak(
            "Mestre Panças",
            "Hahaha, ao menos és sincer"
            f"{player.sufixo}! Toma café no máximo e leva um Bolo-Rei que ainda "
            "te vai dar jeito!",
            title="Mestre",
            color=Colors.GREEN,
        )
        slow_print("  ☕ Cafeína no máximo + 35 HP + 1x Bolo-Rei!", color=Colors.CYAN)

    pause()

    # --- ENCONTRO RELÂMPAGO: MESTRE RITA & MESTRE VARELA ---
    player.meet("Mestre Rita")
    player.meet("Mestre Varela")
    banner("À PORTA DO TRONO", "Mestre Rita & Mestre Varela verificam a tua passagem!", Colors.MAGENTA)
    speak(
        "Mestre Rita",
        "Passaste pela Ala Sul de pé — isso já conta pontos. Só uma última "
        "pergunta antes de entrares.",
        title="Mestre",
        color=Colors.MAGENTA,
    )
    speak(
        "Mestre Varela",
        "Se o Mestre Roldão te pedir uma alteração no código às 23h58, o que dizes?",
        title="Mestre",
        color=Colors.CYAN,
    )
    q_rv = choose(
        "Resposta rápida:",
        [
            "'Sem problema, faço já um commit limpo com mensagem decente!'",
            "'A minha branch é só minha, não se mexe!'",
        ],
    )
    if q_rv == 0:
        speak(
            player.name,
            "Sem problema! Faço já o ajuste e um commit limpo!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.respect += 10
        speak("Mestre Rita", "Boa resposta. Podes entrar.", title="Mestre", color=Colors.MAGENTA)
    else:
        speak(
            player.name,
            "A minha branch é minha, ninguém toca nela!",
            title="Aluvião",
            color=Colors.WHITE,
        )
        player.chaos += 12
        speak(
            "Mestre Rita",
            "Coragem para dizer isso mesmo antes de falar com o Mestre de Curso... "
            "Mais flexões na conta!",
            title="Mestre",
            color=Colors.RED,
        )
        add_flexoes(player, 3, "Mestre Rita")
    return True


def act_three(player: Player) -> bool:
    clear_screen()
    snow_transition("ATO III — O Conselho dos Mestres (`git review`)")
    banner(
        "ATO III — O CONSELHO DOS MESTRES",
        "Mestre Rita • Mestre Varela • Mestre Machado • Mestre Panças",
        Colors.MAGENTA,
    )
    show_hud(player)

    narrate(
        "Entras no grande anfiteatro iluminado por uma árvore de Natal feita "
        "de torres de PC antigas. Quatro Mestres aguardam-te em duas alas "
        "distintas antes do encontro final com o Mestre de Curso."
    )

    wing = choose(
        "Por que ala do Conselho dos Mestres queres avançar?",
        [
            "Ala Norte — Mestre Rita & Mestre Varela",
            "Ala Sul — Mestre Machado & Mestre Panças",
        ],
    )

    ok = _wing_north(player) if wing == 0 else _wing_south(player)
    if not ok:
        return False

    player.add_seal("Autorização do Conselho")
    slow_print(
        "  🏅 Obtiveste: AUTORIZAÇÃO DO CONSELHO! A porta para o Mestre de Curso abriu-se!",
        color=Colors.YELLOW + Colors.BOLD,
    )
    pause("Prima ENTER para avançar até ao Mestre Roldão")
    return True


# ============================================================================
# ATO IV — MESTRE ROLDÃO (Mestre de Curso) & OS 5 FINAIS
# ============================================================================

def _climax_peace_merge(player: Player) -> str:
    """Transição dramática e emotiva antes do final ao propor resolver o Merge em equipa."""
    print()
    speak(
        player.name,
        "Espera, Mestre Roldão! Eu não subi até aqui só para ganhar um combate. "
        "O espírito da Faina e do Natal não é andar à pancada sozinho — é "
        "resolvermos este Merge Conflict juntos!",
        title="Aluvião",
        color=Colors.WHITE,
    )
    narrate(
        "O vento abranda no terraço do DETI. O Mestre Roldão baixa a guarda, "
        "olha para os Selos que reuniste pelo caminho e depois para o ecrã do "
        "servidor onde o conflito continua a piscar.",
        color=Colors.CYAN,
    )
    speak(
        "Mestre Roldão",
        f"Hmm... Olha que era exatamente isso que eu queria ouvir, {player.name}. "
        "Um bom aluno de Engenharia Informática sabe programar, mas um verdadeiro "
        "Aluvião sabe trabalhar em equipa.\n"
        "Então chega aqui ao teclado: escolhe tu a mensagem do commit final para "
        "fecharmos este merge juntos!",
        title="Mestre de Curso",
        color=Colors.MAGENTA,
    )

    msg_choice = choose(
        "Que mensagem escreves no `git commit -m` final?",
        [
            '"Um curso, uma família, Informática — Feliz Natal!"',
            '"fix final definitivo agora vai juro"',
        ],
    )
    if msg_choice == 0:
        commit_msg = "Um curso, uma família, Informática — Feliz Natal!"
        player.christmas_spirit += 10
        player.respect += 10
    else:
        commit_msg = "fix final definitivo agora vai juro"
        player.christmas_spirit += 5
        speak(
            "Mestre Roldão",
            "Hahaha, tinha de ser uma mensagem de commit dessas! Vá, hoje é "
            "Natal, eu deixo passar essa!",
            title="Mestre de Curso",
            color=Colors.MAGENTA,
        )

    info_box(
        [
            "$ git add natal.py",
            f'$ git commit -m "{commit_msg}"',
            "[main 25dec26] Merge made by the 'ort' strategy.",
            " 11 files changed, 100% espírito natalício(+), 0 conflitos(-)",
        ],
        title="TERMINAL DO DETI — MERGE CONCLUÍDO",
        color=Colors.GREEN,
    )
    pause("Prima ENTER para ver o desfecho da noite")

    if len(player.seals) >= 5 and player.respect >= 50:
        _ending_true(player)
        return "true"
    if player.christmas_spirit >= 65 and player.chaos <= 15:
        _ending_pacifist(player)
        return "pacifist"
    _ending_true(player)
    return "true"


def _climax_chaos_force(player: Player) -> str:
    """Transição dramática antes do Final Caótico (`git push --force`)."""
    print()
    speak(
        player.name,
        "Chega de conflitos e revisões! O que é o pior que pode acontecer se "
        "eu fizer um `git push --force` direto na `main`?!",
        title="Aluvião",
        color=Colors.WHITE,
    )
    speak(
        "Mestre Roldão",
        f"{player.name}, PÁRA!! NÃO CARREGUES NO ENTER!!",
        title="Mestre de Curso",
        color=Colors.RED,
    )
    info_box(
        [
            "$ git push --force origin main",
            "Enumerating objects: 2026, done.",
            "remote: ⚠️  ALERTA VERMELHO: HISTÓRICO DO NATAL SOBRESCRITO!",
            "To github.com:deti-ua/natal.git",
            " + deadbeef...c0ffee main -> main (forced update)",
        ],
        title="TERMINAL DO DETI — ERRO CATASTRÓFICO",
        color=Colors.RED,
    )
    pause("Prima ENTER para enfrentar as consequências...")
    _ending_chaos(player)
    return "chaos"


def act_four_and_endings(player: Player) -> str:
    player.meet("Mestre Roldão")
    clear_screen()
    snow_transition("ATO IV — O Topo do DETI (Mestre de Curso)")
    banner(
        "ATO IV — O ENCONTRO FINAL",
        "MESTRE ROLDÃO • Mestre de Curso",
        Colors.MAGENTA,
    )
    print(art.BOSS_ROLDAO_ART)
    show_hud(player)

    narrate(
        "O elevador abre-se no terraço nevado do DETI. À tua frente, um ecrã "
        "gigante pisca em letras vermelhas:\n"
        "  CONFLICT (content): Merge conflict in deti_natal/main.py\n"
        "Diante do servidor principal, de traje impecável, está o MESTRE ROLDÃO, "
        "Mestre de Curso!"
    )

    speak(
        "Mestre Roldão",
        f"Chegaste até ao topo, {player.name}. Passaste pelos Moços e pela Moça, "
        "pelos Marnotos e pela Salineira, e pelos restantes Mestres.\n"
        "A verdade é que este Merge Conflict foi o teste final da Comissão de "
        "Faina — para ver se os nossos Aluviões têm garra, humor e verdadeiro "
        "espírito de curso!\n"
        "Agora mostra-me se mereces resolver este repositório!",
        title="Mestre de Curso",
        color=Colors.MAGENTA,
    )

    if player.flexoes_owed > 0:
        speak(
            "Mestre Roldão",
            f"Espera lá, {player.name}... ainda chegas aqui ao topo a dever "
            f"{player.fn_label}?! Não penses que isso passou despercebido — "
            "vais ter de suar para compensar essa dívida!",
            title="Mestre de Curso",
            color=Colors.YELLOW,
        )
    elif player.total_flexoes_paid > 0:
        speak(
            "Mestre Roldão",
            "Já me constou que foste ao chão pagar de F0 a F9 lá em baixo... "
            "Ao menos assumiste e pagaste a dívida!",
            title="Mestre de Curso",
            color=Colors.CYAN,
        )

    pre_options = [
        "Aceitar o julgamento final do Mestre Roldão",
    ]
    if player.chaos >= 30:
        pre_options.append(
            f"{Colors.RED}Saltar o discurso e correr `git push --force origin main` JÁ!{Colors.RESET}"
        )

    pre = choose("Chegou o momento decisivo:", pre_options)
    if pre == 1:
        return _climax_chaos_force(player)

    hard_mode = player.chaos >= 25
    roldao_enemy = Enemy(
        name="Mestre Roldão",
        title="Mestre de Curso" + (" — Rigor Total" if hard_mode else ""),
        max_hp=128 if hard_mode else 115,
        atk=18 if hard_mode else 16,
        moves=[
            ("Code Review Implacável", 1.05),
            ("Pedido de Alterações às 23h59", 1.1),
            ("Rebase Obrigatório na Main", 0.95),
            ("Olhar de Mestre de Curso", 1.0),
        ],
        charge_move_name="DECRETO DO MESTRE DE CURSO!",
        charge_warning="O Mestre Roldão ergue a capa e prepara o Decreto Supremo!",
        meme_replies=[
            "Haha! Admito, sentido de humor e espírito de Informática não te faltam!",
            "O Pai Natal pode não saber tudo, mas eu vejo esse teu `git log`!",
        ],
        color=Colors.MAGENTA,
        is_boss=True,
        is_final_boss=True,
    )

    if hard_mode:
        speak(
            "Mestre Roldão",
            "Vejo que deixaste um rasto de caos pelo departamento... Nesse caso, "
            "não vou facilitar nem um milímetro!",
            title="Mestre de Curso",
            color=Colors.RED,
        )

    result = _combat_with_revert(player, roldao_enemy)

    if result == "defeat":
        ending_game_over(player)
        return "game_over"

    if result == "chaos_force":
        return _climax_chaos_force(player)

    if result == "merged_peacefully":
        return _climax_peace_merge(player)

    # Vitória por combate normal
    if len(player.seals) >= 4 and player.respect >= 35 and player.christmas_spirit >= 35 and player.chaos < 25:
        _ending_true(player)
        return "true"
    elif player.christmas_spirit >= 55 and player.chaos <= 15:
        _ending_pacifist(player)
        return "pacifist"
    else:
        _ending_combat(player)
        return "combat"


# ============================================================================
# OS 5 FINAIS DISTINTOS
# ============================================================================

def _print_final_scorecard(player: Player, ending_title: str, rank: str, color: str) -> None:
    if player.flexoes_owed > 0:
        speak(
            "Mestre Roldão",
            f"Ah, e não te esqueças: ainda ficaste a dever {player.fn_label}! "
            "Fica guardado no `git log` para a próxima Faina!",
            title="Mestre de Curso",
            color=Colors.YELLOW,
        )

    fn_summary = (
        f"{player.fn_label} por pagar"
        if player.flexoes_owed > 0
        else "0 por pagar"
    )
    if player.total_flexoes_paid > 0:
        fn_summary += f" ({player.total_flexoes_paid} pagas durante o jogo!)"

    info_box(
        [
            f"Final Desbloqueado:   {ending_title}",
            f"Rank:                 {rank}",
            f"Aluvião:              {player.name} ({player.role_name})",
            f"HP Final:             {player.hp}/{player.max_hp}",
            f"Respeito:             {player.respect}",
            f"Espírito Natalício:   {player.christmas_spirit}",
            f"Nível de Caos:        {player.chaos}",
            f"Flexões (Fn):         {fn_summary}",
            f"Selos da Faina:       {len(player.seals)}/5 ({', '.join(player.seals) if player.seals else 'Nenhum'})",
            f"Trajados encontrados: {len(player.trajados_met)}/11",
        ],
        title="RESUMO DA TUA AVENTURA",
        color=color,
    )


def _ending_true(player: Player) -> None:
    clear_screen()
    print(art.VICTORY_ART)
    print(art.CHRISTMAS_TREE)
    banner(
        "FINAL 1 (VERDADEIRO) — O MILAGRE DO MERGE PERFEITO",
        "Merged pull request into main — 0 errors, 0 warnings",
        Colors.GREEN,
    )
    speak(
        "Mestre Roldão",
        f"Parabéns, {player.name}! Provaste respeito pela hierarquia, garra "
        "técnica e um verdadeiro Espírito Natalício. O repositório de Natal "
        "está oficialmente salvo!",
        title="Mestre de Curso",
        color=Colors.MAGENTA,
    )
    narrate(
        "As portas abrem-se e entram todos os 11 membros da Comissão de Faina em "
        "festa! O Marnoto Sid ergue o cachecol a gritar pelos Ultratuxes, o "
        "Marnoto Barreira declara 'Estais de parabéns, sois dign"
        f"{player.sufixo}!', e a árvore de Natal feita de switches ilumina todo o DETI.\n"
        "UM CURSO, UMA FAMÍLIA, INFORMÁTICA!",
        color=Colors.GREEN,
    )
    _print_final_scorecard(
        player,
        "1/5 — O Milagre do Merge Perfeito (VERDADEIRO)",
        "ALUVIÃO LENDÁRIO DE NATAL",
        Colors.GREEN,
    )


def _ending_combat(player: Player) -> None:
    clear_screen()
    print(art.VICTORY_ART)
    banner(
        "FINAL 2 (RAÇA & COMBATE) — SOBREVIVENTE DO `while True`",
        "Venceste pela força bruta, mas faltou um bocadinho de espírito natalício!",
        Colors.YELLOW,
    )
    speak(
        "Mestre Roldão",
        f"Impressionante resistência, {player.name}! Venceste na raça e o "
        "repositório fica desbloqueado. Contudo, para a próxima traz mais "
        "Bolo-Rei e menos sede de combate!",
        title="Mestre de Curso",
        color=Colors.MAGENTA,
    )
    narrate(
        "A Comissão aplaude a tua garra inabalável... mas como castigo natalício "
        "amigável, ficas oficialmente encarregue de dar suporte técnico às "
        "impressoras da família inteira no dia 25 de dezembro!",
        color=Colors.YELLOW,
    )
    _print_final_scorecard(
        player,
        "2/5 — Sobrevivente do `while True`",
        "TANQUE DAS TRINCHEIRAS DO DETI",
        Colors.YELLOW,
    )


def _ending_pacifist(player: Player) -> None:
    clear_screen()
    print(art.CHRISTMAS_TREE)
    banner(
        "FINAL 3 (NATALÍCIO) — CEIA NO DEPARTAMENTO",
        "Quando o Espírito Natalício vence qualquer Merge Conflict!",
        Colors.CYAN,
    )
    speak(
        "Mestre Roldão",
        f"{player.name}, nem foi preciso prolongar o duelo! Trouxeste mais "
        "companheirismo, humor e espírito de curso do que qualquer linha de "
        "código conseguiria compilar. A noite é vossa!",
        title="Mestre de Curso",
        color=Colors.MAGENTA,
    )
    narrate(
        "O Mestre Panças puxa uma mesa, a Salineira Mariana serve chocolate "
        "quente, os Moços e a Moça metem música de Natal e os 11 Trajados "
        "juntam-se à volta do servidor quentinho a aquecer as mãos.\n"
        "UM CURSO, UMA FAMÍLIA, INFORMÁTICA!",
        color=Colors.CYAN,
    )
    _print_final_scorecard(
        player,
        "3/5 — Ceia no Departamento (NATALÍCIO)",
        "ALMA DO NATAL INFORMÁTICO",
        Colors.CYAN,
    )


def _ending_chaos(player: Player) -> None:
    clear_screen()
    print(art.KERNEL_PANIC_ART)
    banner(
        "FINAL 4 (SECRETO / CAÓTICO) — O INCIDENTE DO `git push --force`",
        "O Pai Natal pode não saber tudo, mas o `git log` nunca se esquece!",
        Colors.RED,
    )
    narrate(
        "A árvore de Natal de switches dá Ecrã Azul, o histórico do repositório "
        "explode numa nuvem de purpurina vermelha e o alarme do DETI começa a "
        "tocar 'Jingle Bells' em 8-bit distorcido!",
        color=Colors.RED,
    )
    speak(
        "Mestre Roldão",
        "FORCE PUSH NA MAIN?! COMISSÃO DE FAINA, ATRÁS D"
        f"{'ELE' if player.gender == 'm' else 'ELA'}!!",
        title="Mestre de Curso",
        color=Colors.RED,
    )
    narrate(
        "Corres pelo campus perseguido pelos 11 Trajados — com o Marnoto "
        f"Barreira a gritar 'VOLTAI AQUI, SOIS INSENSAT{player.sufixo.upper()}!' "
        "e o Marnoto Sid a apitar cartão vermelho! A dívida de flexões vai ser eterna...",
        color=Colors.YELLOW,
    )
    _print_final_scorecard(
        player,
        "4/5 — O Incidente do `git push --force` (SECRETO)",
        "TERROR DO `git log`",
        Colors.RED,
    )


def ending_game_over(player: Player) -> None:
    clear_screen()
    print(art.GAME_OVER_ART)
    banner(
        "FINAL 5 (DERROTA) — RECURSION ERROR",
        "A Faina e os bugs levaram a melhor desta vez...",
        Colors.RED,
    )
    narrate(
        "O teu portátil hiberna a 0% de bateria enquanto a neve cai sobre o DETI. "
        "Mas em Engenharia Informática, um traceback é só o começo do próximo "
        "debug! Tenta outra vez e experimenta outro caminho!",
        color=Colors.RED,
    )
    _print_final_scorecard(
        player,
        "5/5 — RecursionError (Game Over)",
        "ALUVIÃO EM RECUPERAÇÃO",
        Colors.RED,
    )
