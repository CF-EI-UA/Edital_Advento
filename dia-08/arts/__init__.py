from .base import Art, Arte
from .campfire import CampfireArt
from .candy_cane import CandyCaneArt
from .christmas_tree import ChristmasTreeArt
from .lights import LightsArt
from .messages import MessagesArt
from .reindeer import ReindeerArt
from .santa import SantaArt
from .snowfall import Neve, Snowfall
from .snowflake import SnowflakeArt
from .gingerbread import GingerbreadArt

ARTES = (
    ChristmasTreeArt,
    CandyCaneArt,
    SnowflakeArt,
    CampfireArt,
    LightsArt,
    MessagesArt,
    SantaArt,
    ReindeerArt,
    GingerbreadArt,
)

# ARTS, Snowfall e Art continuam disponíveis para compatibilidade.
ARTS = ARTES

# Nomes em português mais simples para novos usos.
ArvoreDeNatal = ChristmasTreeArt
BengalaDoce = CandyCaneArt
FlocoDeNeve = SnowflakeArt
Fogueira = CampfireArt
Luzes = LightsArt
Mensagens = MessagesArt
PaiNatal = SantaArt
Rena = ReindeerArt
BonecoDeGengibre = GingerbreadArt

__all__ = (
    "ARTES",
    "ARTS",
    "Art",
    "Arte",
    "Snowfall",
    "Neve",
    "ArvoreDeNatal",
    "BengalaDoce",
    "FlocoDeNeve",
    "Fogueira",
    "Luzes",
    "Mensagens",
    "PaiNatal",
    "Rena",
    "GingerbreadArt",
    "BonecoDeGengibre",
)
