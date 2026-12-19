"""站点处理器加载器模块（CineCircuit 移植版：显式导入全部处理器）。"""
from __future__ import annotations

from typing import List, Type, Optional

from .log import logger
from .sites import _ISiteHandler
from .sites.butterfly import ButterflyHandler
from .sites.gazelle import GazelleHandler
from .sites.hdkylin import HdkylinHandler
from .sites.hhclub import HHClubHandler
from .sites.mteam import MTeamHandler
from .sites.nexusphp import NexusPhpHandler
from .sites.ttg import TtgHandler
from .sites.unit3d import Unit3dHandler
from .sites.xiangdao import XiangdaoHandler

_HANDLER_CLASSES: List[Type[_ISiteHandler]] = [
    ButterflyHandler,
    HdkylinHandler,
    HHClubHandler,
    XiangdaoHandler,
    MTeamHandler,
    GazelleHandler,
    TtgHandler,
    Unit3dHandler,
    NexusPhpHandler,
]


class ModuleLoader:
    """站点处理器加载与匹配。"""

    @staticmethod
    def load_site_handlers() -> List[Type[_ISiteHandler]]:
        logger.info("加载了 %s 个站点处理器", len(_HANDLER_CLASSES))
        return list(_HANDLER_CLASSES)

    @staticmethod
    def get_handler_for_site(
        site_url: str, handlers: List[Type[_ISiteHandler]]
    ) -> Optional[_ISiteHandler]:
        for handler_class in handlers:
            if handler_class.match(site_url):
                return handler_class()
        return None

    @staticmethod
    def get_handler_for_schema(
        schema: str, handlers: List[Type[_ISiteHandler]]
    ) -> Optional[_ISiteHandler]:
        if not schema:
            return None
        for handler_class in handlers:
            if getattr(handler_class, "site_schema", "") == schema:
                return handler_class()
        return None
