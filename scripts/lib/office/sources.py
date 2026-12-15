"""Where the local clients keep their records. Read-only; honours client env overrides."""
from __future__ import annotations

from functools import lru_cache
import os
from pathlib import Path


def codex_sessions() -> Path:
    return Path(os.environ.get("CODEX_HOME", str(Path.home() / ".codex"))) / "sessions"


def claude_projects() -> Path:
    return Path(os.environ.get("CLAUDE_CONFIG_DIR", str(Path.home() / ".claude"))) / "projects"


def all_repos() -> Path:
    """Board scope `all`: every session whose cwd sits under the home folder."""
    return Path.home()


def _git_repo(here: Path) -> tuple[Path, str] | None:
    """(repo folder, display name) of the nearest repo at or above `here`, stopping at home."""
    for folder in (here, *here.parents):
        marker = folder / ".git"
        try:
            if marker.is_dir(): return folder, folder.name
            if marker.is_file():
                gitdir = marker.read_text(errors="ignore")[:4096].strip().removeprefix("gitdir:").strip()
                # A linked worktree is named after its main repo.
                if "/.git/worktrees/" in gitdir: return folder, Path(gitdir.split("/.git/worktrees/")[0]).name or folder.name
                return folder, folder.name
        except OSError: pass
        if folder == Path.home() or folder.parent == folder: return None
    return None


@lru_cache(maxsize=512)
def repo_name(cwd: str) -> str | None:
    """Display name of the git repo holding `cwd`; a repo nested in another reads `outer/inner`
    (personal-os/data). No repo: the folder name. Only the name leaves here, never the path."""
    try: here = Path(cwd).resolve()
    except (OSError, ValueError): return None
    found = _git_repo(here)
    if not found: return here.name or None
    folder, name = found
    outer = _git_repo(folder.parent) if folder.parent != folder else None
    return f"{outer[1]}/{name}" if outer else name
