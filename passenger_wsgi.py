
from __future__ import annotations

import os
import sys

_PROJECT = os.path.dirname(os.path.abspath(__file__))
if _PROJECT not in sys.path:
    sys.path.insert(0, _PROJECT)
os.chdir(_PROJECT)

_home = os.path.expanduser("~")
for _ver in ("3.12", "3.11", "3.10", "3.9", "3.8"):
    _sp = os.path.join(_home, ".local", "lib", f"python{_ver}", "site-packages")
    if os.path.isdir(_sp) and _sp not in sys.path:
        sys.path.append(_sp)

from server import app as application
