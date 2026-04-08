"""Pytest bootstrap for test imports."""

from __future__ import annotations

import sys
from pathlib import Path


MAIN_PYTHON_DIR = Path(__file__).resolve().parents[2] / "main" / "python"
if str(MAIN_PYTHON_DIR) not in sys.path:
    sys.path.insert(0, str(MAIN_PYTHON_DIR))
