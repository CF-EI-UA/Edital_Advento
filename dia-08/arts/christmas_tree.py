import textwrap

from .base import Art


class ChristmasTreeArt(Art):
    template = (
        textwrap.dedent(r'''
                    ,
                  _/^\_
                 <     >
                  /.-.\
                  `/&\`
                 ,@.*;@,
                /_o.I %_\
               (`*--:o(_@;
              /`;--.,__ `')
             ;@`o % O,*`'`&\
            (`'--)_@ ;o %'()\
            /`;--._`''--._O'@;
           /&*,()~o`;-.,_*`""`)
          /`,@ ;+& () o*`;-';\
         (`""--.,_0 +% @' &()\
         /-.,_    ``*'--....-'`)
        /@%;o`:;'--,.__   __.'\
       ;*,&();*@ % &^;~`*`o;@();
       /(); o^~; & ().o@*&`;&%O\
       `"="==""==,,,.,="=="==="`
      __.----.[[color:bright_white]](\[[/color]]-''#####---...___...-----._
    '`         \)_`"""""`
            .--' ')
          o(  )_-\
            `"""` `
        ''')
        .strip("\n")
        .replace("*", "[[cycle]]*[[/cycle]]")
    )

    def __init__(self):
        super().__init__("Árvore de Natal")

    def get_template(self, phase):
        linhas = self.template.splitlines()
        for indice in range(4):
            linhas[indice] = f"[[color:bright_yellow]]{linhas[indice]}[[/color]]"
        for indice in range(4, 19):
            linha = linhas[indice]
            linha = linha.replace("o", "[[color:bright_yellow]]o[[/color]]").replace(
                "@", "[[color:bright_red]]@[[/color]]"
            )
            if indice in (6, 12, 16):
                linha = f"[[color:green]]{linha}[[/color]]"
            linhas[indice] = linha
        indice_rabo_coelho = len(linhas) - 4
        linhas[indice_rabo_coelho] = linhas[indice_rabo_coelho].replace(
            r"\)_",
            "[[color:bright_white]]" + r"\)_" + "[[/color]]",
            1,
        )
        for indice in range(len(linhas) - 3, len(linhas)):
            linhas[indice] = f"[[color:bright_white]]{linhas[indice]}[[/color]]"
        return "\n".join(linhas)
