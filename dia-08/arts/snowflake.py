from .base import Art


class SnowflakeArt(Art):
    templates = (
        r"""
   *  .  *
 . _\/ \/_ .
  \  \ /  /
-==>: X :<==-
  / _/ \_ \
 '  /\ /\  '
   *  '  *
""",
        r"""
       o
  o    :    o
    '.\'/.'
    :->@<-:
    .'/.\'.
  o    :    o
       o
""",
        r"""
       :
 '.___/*\___.'
   \* \ / */
    >--X--<
   /*_/ \_*\ 
 .'   \*/   '.
""",
    )

    def __init__(self):
        super().__init__("Floco de neve")

    def get_template(self, phase):
        modelo = self.templates[phase % len(self.templates)].strip("\r\n")
        return f"[[color:bright_white]]{modelo}[[/color]]"
