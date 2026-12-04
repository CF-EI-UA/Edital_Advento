"""Utilitários de interface de terminal (cores ANSI, caixas, barras e menus)."""

import os
import re
import sys
import textwrap
import time

# Ativar suporte ANSI no Windows (sem impacto em macOS/Linux)
if os.name == "nt":
    os.system("")


class Colors:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    ITALIC = "\033[3m"

    RED = "\033[91m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    MAGENTA = "\033[95m"
    CYAN = "\033[96m"
    WHITE = "\033[97m"
    GRAY = "\033[90m"

    BG_RED = "\033[41m"
    BG_GREEN = "\033[42m"
    BG_BLUE = "\033[44m"


ANSI_RE = re.compile(r"\033\[[0-9;]*m")

# Controlo global da velocidade do texto (pode ser alternado no menu ou via --fast)
FAST_MODE = False
WIDTH = 74


def set_fast_mode(enabled: bool) -> None:
    global FAST_MODE
    FAST_MODE = enabled


def is_fast_mode() -> bool:
    return FAST_MODE


def strip_ansi(text: str) -> str:
    return ANSI_RE.sub("", text)


def clear_screen() -> None:
    if sys.stdout.isatty():
        os.system("cls" if os.name == "nt" else "clear")
    else:
        print("\n" + "=" * WIDTH + "\n")


def slow_print(text: str = "", delay: float = 0.014, color: str = "") -> None:
    """Imprime texto com efeito subtil de máquina de escrever (respeita FAST_MODE)."""
    prefix = color if color else ""
    suffix = Colors.RESET if color else ""

    if FAST_MODE or delay <= 0 or not sys.stdout.isatty():
        print(f"{prefix}{text}{suffix}")
        return

    if prefix:
        sys.stdout.write(prefix)
    for ch in text:
        sys.stdout.write(ch)
        sys.stdout.flush()
        if ch in ".!?":
            time.sleep(delay * 3)
        elif ch in ",;:":
            time.sleep(delay * 1.8)
        else:
            time.sleep(delay)
    if suffix:
        sys.stdout.write(suffix)
    sys.stdout.write("\n")
    sys.stdout.flush()


def narrate(text: str, color: str = Colors.WHITE, delay: float = 0.012) -> None:
    """Imprime parágrafos narrativos com quebra de linha elegante."""
    for paragraph in text.strip().split("\n"):
        if not paragraph.strip():
            print()
            continue
        wrapped = textwrap.fill(paragraph.strip(), width=WIDTH - 2)
        for line in wrapped.split("\n"):
            slow_print(f"  {line}", delay=delay, color=color)
    print()


def speak(
    speaker: str,
    text: str,
    title: str = "",
    color: str = Colors.CYAN,
    delay: float = 0.013,
) -> None:
    """Bloco de diálogo estilizado para um Trajado ou personagem."""
    header = f"{Colors.BOLD}{color}{speaker}{Colors.RESET}"
    if title:
        header += f" {Colors.GRAY}({title}){Colors.RESET}"
    print(f"  {color}┏━━{Colors.RESET} {header}")
    for paragraph in text.strip().split("\n"):
        if not paragraph.strip():
            print(f"  {color}┃{Colors.RESET}")
            continue
        wrapped = textwrap.fill(paragraph.strip(), width=WIDTH - 8)
        for line in wrapped.split("\n"):
            if FAST_MODE or delay <= 0 or not sys.stdout.isatty():
                print(f"  {color}┃{Colors.RESET} {line}")
            else:
                sys.stdout.write(f"  {color}┃{Colors.RESET} ")
                for ch in line:
                    sys.stdout.write(ch)
                    sys.stdout.flush()
                    time.sleep(delay)
                sys.stdout.write("\n")
                sys.stdout.flush()
    print(f"  {color}┗{'━' * 40}{Colors.RESET}\n")


def banner(title: str, subtitle: str = "", color: str = Colors.GREEN) -> None:
    """Cabeçalho de ato ou secção (sem risco de desalinhamento com emojis)."""
    line = "═" * WIDTH
    print(f"\n{color}{Colors.BOLD}{line}{Colors.RESET}")
    print(f"  {color}{Colors.BOLD}{title}{Colors.RESET}")
    if subtitle:
        print(f"  {Colors.DIM}{subtitle}{Colors.RESET}")
    print(f"{color}{Colors.BOLD}{line}{Colors.RESET}\n")


def divider(color: str = Colors.GRAY) -> None:
    print(f"{color}{'─' * WIDTH}{Colors.RESET}")


def info_box(lines: list[str], title: str = "", color: str = Colors.YELLOW) -> None:
    """Caixa informativa com margem esquerda limpa."""
    if title:
        print(f"  {color}{Colors.BOLD}┌── {title} ──{Colors.RESET}")
    else:
        print(f"  {color}┌{'─' * 44}{Colors.RESET}")
    for line in lines:
        print(f"  {color}│{Colors.RESET} {line}")
    print(f"  {color}└{'─' * 44}{Colors.RESET}\n")


def bar(current: int, maximum: int, length: int = 18, color: str = Colors.GREEN) -> str:
    """Constrói uma barra de progresso colorida."""
    maximum = max(1, maximum)
    ratio = max(0.0, min(1.0, current / maximum))
    filled = int(round(ratio * length))
    empty = length - filled
    return f"{color}[{'█' * filled}{'░' * empty}]{Colors.RESET} {current}/{maximum}"


def show_hud(player) -> None:
    """Mostra o painel compacto de estado do Aluvião."""
    hp_color = (
        Colors.GREEN
        if player.hp > player.max_hp * 0.5
        else (Colors.YELLOW if player.hp > player.max_hp * 0.25 else Colors.RED)
    )
    fn_color = (
        Colors.GRAY
        if player.flexoes_owed == 0
        else (Colors.RED if player.flexoes_owed >= 7 else Colors.YELLOW)
    )
    fn_display = player.fn_label if player.flexoes_owed > 0 else "Nenhuma"
    divider(Colors.GRAY)
    print(
        f"  {Colors.BOLD}{Colors.WHITE}{player.name}{Colors.RESET} "
        f"{Colors.GRAY}({player.role_name}){Colors.RESET}   "
        f"{Colors.CYAN}Selos:{Colors.RESET} {len(player.seals)}/5"
    )
    print(
        f"  HP:      {bar(player.hp, player.max_hp, 16, hp_color)}   "
        f"Cafeína: {bar(player.caffeine, player.max_caffeine, 12, Colors.BLUE)}"
    )
    print(
        f"  {Colors.YELLOW}Respeito:{Colors.RESET} {player.respect:<4}  "
        f"{Colors.GREEN}Espírito Natalício:{Colors.RESET} {player.christmas_spirit:<4}  "
        f"{Colors.MAGENTA}Itens:{Colors.RESET} {player.total_items():<2}  "
        f"{fn_color}Dívida: {fn_display}{Colors.RESET}"
    )
    divider(Colors.GRAY)
    print()


def pause(prompt: str = "Prima ENTER para continuar...") -> None:
    input(f"  {Colors.GRAY}[{prompt}]{Colors.RESET} ")
    print()


def choose(prompt: str, options: list[str]) -> int:
    """Mostra opções numeradas e devolve o índice escolhido (0-based)."""
    print(f"  {Colors.BOLD}{Colors.YELLOW}{prompt}{Colors.RESET}")
    for idx, opt in enumerate(options, start=1):
        print(f"    {Colors.CYAN}[{idx}]{Colors.RESET} {opt}")
    print()

    while True:
        raw = input(f"  {Colors.BOLD}> Escolha (1-{len(options)}): {Colors.RESET}").strip()
        if raw.isdigit():
            choice = int(raw)
            if 1 <= choice <= len(options):
                print()
                return choice - 1
        print(f"  {Colors.RED}Opção inválida. Escreve um número de 1 a {len(options)}.{Colors.RESET}")


def ask_text(prompt: str, default: str = "Aluvião") -> str:
    val = input(f"  {Colors.BOLD}{Colors.CYAN}{prompt}{Colors.RESET} ").strip()
    return val if val else default


def snow_transition(message: str = "A carregar o próximo ato...") -> None:
    """Pequena animação de neve ASCII no terminal."""
    if FAST_MODE or not sys.stdout.isatty():
        print(f"  {Colors.CYAN}*  .  *  {message}  *  .  *{Colors.RESET}\n")
        return
    frames = [
        "  *   .   *   .   *   .   *   .   *",
        "    .   *   .   *   .   *   .   *  ",
        "  .   *   .   *   .   *   .   *   .",
    ]
    print(f"  {Colors.CYAN}{Colors.BOLD}{message}{Colors.RESET}")
    for frame in frames:
        print(f"{Colors.WHITE}{frame}{Colors.RESET}")
        time.sleep(0.18)
    print()
