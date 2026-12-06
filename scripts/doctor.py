#!/usr/bin/env python3
"""环境自检 —— 区分「坏了」与「按设计就不该有」。

刻意只用标准库：本脚本的头号用途就是诊断 .venv 缺失/未装依赖，
所以它必须能用系统 python3 直接跑。

三种结论，语义不同：
  error    — 仓库/环境坏了，给出修复命令
  expected — 预期状态（典型：无 private repo 权限时 data/ 未 checkout），
             不是故障；但要写清哪些命令因此不可用
  warning  — 能跑，但结果会缺一块

退出码：只有 error 才是 1。expected/warning 一律 0 ——
把权限边界报成失败会训练用户忽略这个命令。
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.flows import compute_input_hash, load_registry, validate, validate_schedules  # noqa: E402

# PERSONAL_OS_ROOT 只为验证 public-only checkout 那条路径而存在 ——
# 不指向它就没法证明「data 缺失被报成 expected 而不是 error」。
ROOT = Path(os.environ.get("PERSONAL_OS_ROOT") or Path(__file__).resolve().parents[1])
VENV_PY = ROOT / ".venv" / "bin" / "python3"
# Finance is optional; core private configuration is required for personal runs.
FINANCE_FILES = ("savings.yaml", "portfolio.yaml", "policy.yaml")
# public 的市场数据：任何 checkout 都该有，缺了就是 error（不再享受 data/ 的豁免）。
MARKET_FILES = ("interest_rates.yaml", "fx.yaml")

RULE = "─" * 66
LABEL = {"ok": "OK", "error": "Error", "expected": "Expected", "warning": "Warning"}


class Report:
    def __init__(self) -> None:
        self.rows: list[tuple[str, str, str, list[str]]] = []

    def add(self, status: str, name: str, detail: str, hints: list[str] | None = None) -> None:
        self.rows.append((status, name, detail, hints or []))

    @property
    def failed(self) -> bool:
        return any(status == "error" for status, *_ in self.rows)

    def render(self) -> None:
        print("[Doctor] Personal-OS 环境自检")
        print(RULE)
        for status, name, detail, hints in self.rows:
            print(f"  [Status: {LABEL[status]}] {name} — {detail}")
            for hint in hints:
                print(f"      → {hint}")
        print(RULE)
        if self.failed:
            print("结论: 有 error，先按上面的修复命令处理。")
        else:
            print("结论: 无 error。expected/warning 只影响覆盖范围，不影响可运行性。")


def check_python(r: Report) -> bool:
    if not VENV_PY.is_file():
        r.add("error", "Python venv", f"缺少 {VENV_PY.relative_to(ROOT)}", ["make setup"])
        return False
    probe = subprocess.run(
        [str(VENV_PY), "-c", "import yaml, pydantic"],
        capture_output=True,
        text=True,
    )
    if probe.returncode != 0:
        first = (probe.stderr.strip().splitlines() or ["import 失败"])[-1]
        r.add("error", "Python deps", f"venv 存在但依赖不全: {first}", ["make setup"])
        return False
    r.add("ok", "Python venv", ".venv/bin/python3 + yaml/pydantic 就位")
    return True


def check_private_data(r: Report) -> bool:
    data = ROOT / "data"
    if not data.exists() or not any(data.iterdir()):
        r.add("expected", "Private data", "尚未接入自己的 data 仓库", ["make setup-private DATA_REPO=<your-private-repo-url>"])
        return False
    probe = subprocess.run(["git", "-C", str(data), "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    repo_attached = probe.returncode == 0 and Path(probe.stdout.strip()).resolve() == data.resolve()
    if not repo_attached:
        r.add("warning", "Private repository", "data/ 有文件，但不是独立 Git 仓库；现有文件未被更改", ["先把现有 data/ 内容安全迁入你自己的私仓"])
    else:
        r.add("ok", "Private repository", "data/ 是独立 Git 仓库")

    settings = data / "config" / "settings.yaml"
    thresholds = data / "config" / "thresholds.yaml"
    if not settings.is_file() or not thresholds.is_file():
        r.add("error", "Personal configuration", "缺少 data/config/settings.yaml 或 thresholds.yaml", ["从 templates/*.example.yaml 复制并逐项设置"])
    elif VENV_PY.is_file():
        check = subprocess.run(
            [str(VENV_PY), "-c", "import sys; sys.path.insert(0, 'scripts'); from lib.clock import user_timezone; from lib.config import load_thresholds; user_timezone(); load_thresholds()"],
            cwd=ROOT, capture_output=True, text=True,
        )
        if check.returncode:
            r.add("error", "Personal configuration", (check.stderr.strip().splitlines() or ["配置无效"])[-1], ["核对 owner_configured、timezone 和 thresholds schema"])
        else:
            r.add("ok", "Personal configuration", "私有时区与阈值已验证")
    profile = data / "user_profile.md"
    if not profile.is_file() or "TODO:" in profile.read_text(encoding="utf-8"):
        r.add("warning", "User profile", "data/user_profile.md 尚未填写；排期与个人建议不可用")

    finance = ROOT / "data" / "finance"
    missing = [f for f in FINANCE_FILES if not (finance / f).is_file()]
    if not missing:
        r.add("ok", "Private data", "data/finance/*.yaml 已 checkout")
        return repo_attached
    r.add(
        "expected",
        "Private data",
        f"data/finance/ 缺 {', '.join(missing)} —— 理财模块尚未配置",
        [
            "make wealth / make web 需要完整 finance 文件",
        ],
    )
    return repo_attached


def check_market_data(r: Report) -> None:
    """market/ 是 public 的，没有"未 checkout"这种借口 —— 缺了就是 error。"""
    market = ROOT / "market"
    missing = [f for f in MARKET_FILES if not (market / f).is_file()]
    if not missing:
        r.add("ok", "Market data", "market/*.yaml 就位 (public，无需 private 权限)")
        return
    r.add(
        "error",
        "Market data",
        f"market/ 缺 {', '.join(missing)}",
        ["这些文件在 public 仓，不该缺失 —— 检查是否被误删或误移回 data/"],
    )


def check_pipeline_prices(r: Report) -> None:
    d = ROOT / "repos" / "ai-stock-analysis" / "data"
    if d.is_dir() and any(d.iterdir()):
        r.add("ok", "Price pipeline", f"repos/ai-stock-analysis/data/ 有 {len(list(d.iterdir()))} 个 ticker")
        return
    r.add(
        "warning",
        "Price pipeline",
        "repos/ai-stock-analysis/data/ 不存在或为空 —— 股票将全部 unpriced，合计被低估",
        ["git submodule update --init repos/ai-stock-analysis"],
    )


def check_web(r: Report, as_error: bool) -> None:
    if (ROOT / "web" / "node_modules").is_dir():
        r.add("ok", "Web deps", "web/node_modules 就位")
        return
    r.add(
        "error" if as_error else "warning",
        "Web deps",
        "web/node_modules 缺失 —— CLI 不依赖它，仅 dashboard 需要",
        ["cd web && npm i"],
    )


def _agents_md_paths() -> list[str]:
    """抽取 docs/repo-layout.md 目录结构块里声明的每条路径。

    这一项存在的理由：AGENTS.md 把每个 agent 指向 docs/repo-layout.md，
    路径写错会直接让 agent 读错文件。
    一次性人工核对挡不住后续 schema 改动带来的复发，所以做成自检项。
    """
    text = (ROOT / "docs" / "repo-layout.md").read_text(encoding="utf-8")
    # 该文档于 fc6a5ed 全文译为英文，标题从「目录结构」变成「Directory Structure」。
    # 两种都认，避免再翻一次语言就把自检打哑。
    heading = re.search(r"^##\s*(?:目录结构|Directory Structure)\s*$", text, re.M)
    if not heading:
        return []
    # 标题与 fence 之间允许有说明文字（例如「本块由 make doctor 校验」那句）
    m = re.search(r"```[^\n]*\n(.*?)```", text[heading.end():], re.S)
    if not m:
        return []
    out = []
    for line in m.group(1).splitlines():
        hit = re.match(r"\s*(/[\w./-]+)", line)
        if hit:
            out.append(hit.group(1))
    return out


def check_doc_paths(r: Report, data_available: bool) -> None:
    paths = _agents_md_paths()
    if not paths:
        r.add(
            "error",
            "Doc paths",
            "docs/repo-layout.md 里找不到 `## Directory Structure`（或旧标题 `## 目录结构`）下的代码块 —— 无法校验",
            ["恢复该块，或同步改 scripts/doctor.py 的解析逻辑"],
        )
        return
    broken, skipped = [], 0
    for p in paths:
        if not data_available and (p == "/data" or p.startswith("/data/")):
            skipped += 1
            continue
        if not (ROOT / p.lstrip("/")).exists():
            broken.append(p)
    suffix = f"（{skipped} 条 data/ 路径因未 checkout 豁免）" if skipped else ""
    if broken:
        r.add(
            "error",
            "Doc paths",
            f"docs/repo-layout.md 目录结构有 {len(broken)} 条路径不存在: {', '.join(broken)}{suffix}",
            ["改 docs/repo-layout.md 使其与真实布局一致 —— 它是注入给 agent 的地图"],
        )
    else:
        r.add("ok", "Doc paths", f"docs/repo-layout.md 目录结构 {len(paths) - skipped} 条路径全部存在{suffix}")


def check_flows_freshness(r: Report) -> None:
    """web/public/flows.json 是 make flows 的派生产物 —— 校验它没有过期，
    而不是重新跑一遍完整抽取（那是 make flows 自己的事）。"""
    flows_json = ROOT / "web" / "public" / "flows.json"
    if not flows_json.is_file():
        r.add(
            "warning",
            "Flow graph",
            "web/public/flows.json 不存在 —— /flows 仪表盘还没生成过",
            ["make flows"],
        )
        return
    try:
        stored = json.loads(flows_json.read_text(encoding="utf-8")).get("input_hash")
    except (json.JSONDecodeError, OSError):
        r.add("error", "Flow graph", "flows.json 不是合法 JSON", ["make flows"])
        return
    current = compute_input_hash(ROOT)
    if stored == current:
        r.add("ok", "Flow graph", "flows.json 与 Makefile/scripts/AGENTS.md 当前状态一致")
    else:
        r.add(
            "warning",
            "Flow graph",
            "flows.json 已过期 —— Makefile/scripts/AGENTS.md 有改动没同步",
            ["make flows"],
        )


def check_workflow_registry(r: Report) -> None:
    """config/workflows.toml 是唯一的 workflow 清单 —— 校验它没和 skills /
    Makefile / hooks / launchd 漂移。详细表格看 make workflows。"""
    workflows, problems = load_registry(ROOT)
    problems += validate(ROOT, workflows)
    problems += validate_schedules(workflows, Path.home() / "Library" / "LaunchAgents")
    errors = [p.message for p in problems if p.level == "error"]
    warnings = [p.message for p in problems if p.level == "warning"]
    if errors:
        r.add("error", "Workflow registry", f"{len(errors)} 处错误", errors + warnings + ["make workflows"])
    elif warnings:
        r.add("warning", "Workflow registry", f"{len(warnings)} 处漂移", warnings + ["make workflows"])
    else:
        r.add("ok", "Workflow registry", f"{len(workflows)} 个 workflow 与 skills/Makefile/hooks/launchd 一致")


def check_nutrition_fields(r: Report) -> None:
    """Compare the public nutrition owner with the adapter without importing YAML here."""
    schema = ROOT / "datasets" / "nutrition" / "schema.yaml"
    if not schema.is_file():
        r.add("expected", "Nutrition schema", "datasets/nutrition unavailable")
        return
    if not VENV_PY.is_file():
        r.add("error", "Nutrition schema", "Python venv unavailable for YAML parity check")
        return
    probe = subprocess.run(
        [str(VENV_PY), "-c",
         "import json,sys,yaml; sys.path.insert(0,'scripts'); "
         "from lib.nutrition.query import MICRONUTRIENT_FIELDS; "
         "owner=yaml.safe_load(open(sys.argv[1],encoding='utf-8'))['food']['micronutrient_fields']; "
         "print(json.dumps({'owner':owner,'adapter':MICRONUTRIENT_FIELDS}))", str(schema)],
        cwd=Path(__file__).resolve().parents[1], capture_output=True, text=True,
    )
    if probe.returncode:
        r.add("error", "Nutrition schema", (probe.stderr.strip().splitlines() or ["malformed schema"])[-1])
        return
    fields = json.loads(probe.stdout)
    if fields["owner"] != fields["adapter"]:
        r.add("error", "Nutrition schema", "micronutrient fields drifted from datasets/nutrition/schema.yaml")
    else:
        r.add("ok", "Nutrition schema", "micronutrient fields match datasets/nutrition")


def check_notes_retrieval(r: Report) -> None:
    """Run the private golden queries so a renamed note can't silently break lookup."""
    queries = ROOT / "data" / "notes" / "_queries.yaml"
    if not queries.is_file():
        r.add("expected", "Notes retrieval", "data/notes/_queries.yaml unavailable")
        return
    if not VENV_PY.is_file():
        r.add("error", "Notes retrieval", "Python venv unavailable for kb_eval", ["make setup"])
        return
    probe = subprocess.run(
        [str(VENV_PY), str(Path(__file__).resolve().parent / "kb_eval.py"),
         "--directory", str(ROOT / "data" / "notes"), "--recursive", "--queries", str(queries)],
        cwd=ROOT, capture_output=True, text=True,
    )
    lines = (probe.stdout or probe.stderr).strip().splitlines() or ["kb_eval produced no output"]
    lines[0] = re.sub(r"^\[Status: \w+\]\s*", "", lines[0])
    if probe.returncode:
        r.add("warning", "Notes retrieval", lines[0], lines[1:] + ["make kb-notes-eval"])
    else:
        r.add("ok", "Notes retrieval", lines[0])


def main() -> int:
    web_as_error = "--web" in sys.argv
    r = Report()
    check_python(r)
    data_available = check_private_data(r)
    check_market_data(r)
    check_pipeline_prices(r)
    check_web(r, as_error=web_as_error)
    check_doc_paths(r, data_available)
    check_flows_freshness(r)
    check_workflow_registry(r)
    check_nutrition_fields(r)
    check_notes_retrieval(r)
    r.render()
    return 1 if r.failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
