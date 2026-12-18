"""Abre uma nova janela de terminal, opcionalmente a correr um comando.

Funciona em Windows (cmd ou PowerShell), macOS (Terminal) e Linux
(gnome-terminal, konsole, xfce4-terminal, xterm, ...).

Uso na linha de comandos:
    python abrir_terminal.py
    python abrir_terminal.py -c "python --version"
    python abrir_terminal.py -c "dir" --pasta "C:\\Users" --shell powershell
"""

import argparse
import os
import shlex
import shutil
import subprocess
import sys


def abrir_terminal(comando=None, pasta=None, shell="cmd", titulo="Terminal",
                   colunas=None, linhas=None):
    """Abre uma janela de terminal nova e devolve o processo criado.

    comando: comando a executar na janela (a janela fica aberta no fim).
    pasta:   pasta onde o terminal começa (por omissão, a pasta atual).
    shell:   só no Windows, "cmd" ou "powershell".
    titulo:  título da janela (Windows e alguns terminais Linux).
    colunas, linhas: tamanho da janela em caracteres (opcional).
    """
    pasta = os.path.abspath(pasta or os.getcwd())

    if sys.platform == "win32":
        return _abrir_windows(comando, pasta, shell, titulo, colunas, linhas)
    if sys.platform == "darwin":
        return _abrir_macos(comando, pasta, colunas, linhas)
    return _abrir_linux(comando, pasta, titulo, colunas, linhas)


def _abrir_windows(comando, pasta, shell, titulo, colunas, linhas):
    tamanho = colunas and linhas
    wt = shutil.which("wt")
    if shell == "powershell":
        exe = shutil.which("pwsh") or "powershell"
        script = f"$Host.UI.RawUI.WindowTitle = '{titulo}'"
        if comando:
            script += f"; {comando}"
        if wt:
            args = [wt, "--size", f"{colunas},{linhas}"] if tamanho else [wt]
            args += ["-d", pasta, "--title", titulo, exe, "-NoExit", "-Command", script]
            return subprocess.Popen(args)
        args = [exe, "-NoExit", "-Command", script]
        return subprocess.Popen(
            args, cwd=pasta, creationflags=subprocess.CREATE_NEW_CONSOLE
        )

    if wt:
        # Windows Terminal: só aceita o tamanho no arranque (--size).
        args = f'"{wt}"'
        if tamanho:
            args += f" --size {colunas},{linhas}"
        args += f' -d "{pasta}" --title "{titulo}" cmd /k'
        if comando:
            args += f" {comando}"
        return subprocess.Popen(args)

    # Consola clássica (conhost): o tamanho muda-se com "mode con".
    linha = f"title {titulo}"
    if tamanho:
        linha += f" & mode con: cols={colunas} lines={linhas}"
    if comando:
        linha += f" & {comando}"
    # Passa-se como texto: o cmd não entende as aspas escapadas (\")
    # que o Python poria se fosse uma lista.
    return subprocess.Popen(
        f'cmd /k "{linha}"', cwd=pasta, creationflags=subprocess.CREATE_NEW_CONSOLE
    )


def _abrir_macos(comando, pasta, colunas, linhas):
    linha = f"cd {shlex.quote(pasta)}"
    if colunas and linhas:
        linha += f"; printf '\\e[8;{linhas};{colunas}t'"
    if comando:
        linha += f"; {comando}"
    linha = linha.replace("\\", "\\\\").replace('"', '\\"')
    script = f'tell application "Terminal" to do script "{linha}"\n' \
             'tell application "Terminal" to activate'
    return subprocess.Popen(["osascript", "-e", script])


def _abrir_linux(comando, pasta, titulo, colunas, linhas):
    # No fim do comando abre uma shell, para a janela não fechar logo.
    shell_user = os.environ.get("SHELL", "/bin/bash")
    interior = f"{comando}; exec {shell_user}" if comando else f"exec {shell_user}"
    corre = ["bash", "-c", interior]

    geo = f"{colunas}x{linhas}" if colunas and linhas else "80x24"
    candidatos = [
        ("gnome-terminal", ["gnome-terminal", f"--geometry={geo}", f"--title={titulo}", "--"] + corre),
        ("konsole", ["konsole", "-e"] + corre),
        ("xfce4-terminal", ["xfce4-terminal", f"--title={titulo}", "-x"] + corre),
        ("x-terminal-emulator", ["x-terminal-emulator", "-e"] + corre),
        ("xterm", ["xterm", "-geometry", geo, "-T", titulo, "-e"] + corre),
    ]
    for nome, args in candidatos:
        if shutil.which(nome):
            return subprocess.Popen(args, cwd=pasta)
    raise RuntimeError("Não encontrei nenhum terminal instalado (ex.: xterm).")


def main():
    p = argparse.ArgumentParser(description="Abre uma nova janela de terminal.")
    p.add_argument("-c", "--comando", help="comando a correr na nova janela")
    p.add_argument("-p", "--pasta", help="pasta inicial do terminal")
    p.add_argument("-s", "--shell", choices=["cmd", "powershell"], default="cmd",
                   help="shell a usar no Windows (por omissão: cmd)")
    p.add_argument("-t", "--titulo", default="Terminal", help="título da janela")
    p.add_argument("--tamanho", help="tamanho da janela, ex.: 100x30")
    a = p.parse_args()
    colunas = linhas = None
    if a.tamanho:
        colunas, linhas = (int(n) for n in a.tamanho.lower().split("x"))
    abrir_terminal(a.comando, a.pasta, a.shell, a.titulo, colunas, linhas)


if __name__ == "__main__":
    main()
