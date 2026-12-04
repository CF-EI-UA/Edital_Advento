#!/usr/bin/env python3
"""Git Push de Natal — RPG de Terminal de Engenharia Informática (UA)."""

import sys
import acts
import art
from ui import (
    Colors,
    choose,
    clear_screen,
    info_box,
    is_fast_mode,
    pause,
    set_fast_mode,
    slow_print,
)


def show_help() -> None:
    clear_screen()
    print(art.TITLE_ART)
    info_box(
        [
            "• Hierarquia da Faina: Moços/Moça → Marnotos/Salineira → Mestres.",
            "• Escolhe o teu género para jogares como Lodo ou Lama.",
            "• Cuidado com as más ações: vais acumulando dívida de flexões (F0, F1, F2...).",
            "  Se chegares a F9, vais ter de as pagar logo ali!",
            "• Em combate: usa `Defender (try...except)` quando aparecer aviso de golpe carregado!",
            "• Existem 5 finais diferentes e duas alas no Conselho dos Mestres (Ala Norte vs Ala Sul).",
        ],
        title="COMO JOGAR & REGRAS",
        color=Colors.CYAN,
    )
    pause("Prima ENTER para voltar ao menu")


def run_game_session() -> None:
    player = acts.create_character()

    if not acts.act_one(player):
        acts.ending_game_over(player)
        pause("Prima ENTER para voltar ao menu principal")
        return

    if not acts.act_two(player):
        acts.ending_game_over(player)
        pause("Prima ENTER para voltar ao menu principal")
        return

    if not acts.act_three(player):
        acts.ending_game_over(player)
        pause("Prima ENTER para voltar ao menu principal")
        return

    acts.act_four_and_endings(player)
    pause("Prima ENTER para voltar ao menu principal")


def _configure_utf8() -> None:
    """Garante saída UTF-8 segura em terminais Windows/macOS/Linux."""
    for stream in (sys.stdout, sys.stderr):
        try:
            if hasattr(stream, "reconfigure"):
                stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def main() -> None:
    _configure_utf8()
    if "--fast" in sys.argv:
        set_fast_mode(True)

    try:
        while True:
            clear_screen()
            print(art.TITLE_ART)
            speed_label = "Instantâneo" if is_fast_mode() else "Clássico (Máquina de Escrever)"
            choice = choose(
                "Bem-vindo ao Git Push de Natal!",
                [
                    "🎄 Novo Jogo — Salvar o Natal no DETI!",
                    "📖 Como Jogar & Regras",
                    f"⚡ Velocidade do Texto: {speed_label}",
                    "🚪 Sair (`git stash` e ir dormir)",
                ],
            )
            if choice == 0:
                run_game_session()
            elif choice == 1:
                show_help()
            elif choice == 2:
                set_fast_mode(not is_fast_mode())
            else:
                slow_print(
                    "  Até já! Um curso, uma família, Informática! 🎄",
                    color=Colors.GREEN,
                )
                break
    except (KeyboardInterrupt, EOFError):
        print()
        slow_print(
            "\n  [Saída detetada] `git stash` feito com sucesso! Feliz Natal! 🎄",
            color=Colors.YELLOW,
        )


if __name__ == "__main__":
    main()
