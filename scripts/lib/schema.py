"""Pydantic models: schema boundary for all frontmatter + thresholds."""
from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class Sleep(BaseModel):
    model_config = ConfigDict(extra="forbid")
    duration: float | None = None
    deep_min: int | None = None
    light_min: int | None = None
    rem_min: int | None = None
    awake_min: int | None = None
    nap_min: int | None = None
    avg_hr: int | None = None
    min_hr: int | None = None
    max_hr: int | None = None


class Readiness(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hrv: float | None = None
    hrv_baseline: float | None = None
    rhr: int | None = None
    tired_rate: float | None = None
    ati: float | None = None
    cti: float | None = None
    load_ratio: float | None = None
    stamina_level: int | None = None
    performance: int | None = None


class Training(BaseModel):
    model_config = ConfigDict(extra="forbid")
    today_load: float | None = None
    vo2max: float | None = None
    lthr: int | None = None


class Activity(BaseModel):
    model_config = ConfigDict(extra="forbid")
    type: str | None = None
    name: str | None = None
    duration_min: float | None = None
    distance_km: float | None = None
    avg_hr: int | None = None
    calories: int | None = None
    training_load: float | None = None
    elevation_m: float | None = None
    avg_power: int | None = None


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")
    weight: float | None = None
    body_fat_pct: float | None = None
    muscle_kg: float | None = None
    visceral_fat: int | None = None
    bmi: float | None = None
    water_pct: float | None = None
    protein_pct: float | None = None
    bone_mass_kg: float | None = None
    basal_metabolism: int | None = None
    waist_cm: float | None = None


class DailySpend(BaseModel):
    model_config = ConfigDict(extra="forbid")
    amount: float | None = None
    category: str | None = None
    item: str | None = None
    note: str | None = None


class Adherence(BaseModel):
    """Timetable adherence flag — replaces narrative sections for plan-vs-reality tracking.

    timetable: ✅ = followed plan / ⚠️ = minor deviation / 🔴 = broke plan
    deviation_note: free-text root cause; expected only when timetable != ✅
    """
    model_config = ConfigDict(extra="forbid")
    timetable: Literal["✅", "⚠️", "🔴"] | None = None
    deviation_note: str | None = None


class DailyLog(BaseModel):
    """Combined manual observations and fitness data for a date."""

    model_config = ConfigDict(extra="forbid")

    date: date
    energy_level: int | None = Field(default=None, ge=1, le=10)
    deep_work_hours: float | None = None
    coros_synced: bool | None = None  # legacy recorded provenance; ephemeral MCP inputs do not rewrite logs
    sleep: Sleep = Field(default_factory=Sleep)
    readiness: Readiness = Field(default_factory=Readiness)
    training: Training = Field(default_factory=Training)
    activities: list[Activity] = Field(default_factory=list)
    caffeine_cutoff: str | None = None
    primary_blocker: str | None = None
    daily_spend: list[DailySpend] = Field(default_factory=list)
    mental_load: int | None = Field(default=None, ge=1, le=7)
    body: Body = Field(default_factory=Body)
    adherence: Adherence = Field(default_factory=Adherence)

    @field_validator("activities", mode="before")
    @classmethod
    def _normalize_activities(cls, v: Any) -> Any:
        # YAML `activities: []` → []; `activities:` (None) → []
        if v is None:
            return []
        return v

    @field_validator("daily_spend", mode="before")
    @classmethod
    def _normalize_spend(cls, v: Any) -> Any:
        if v is None:
            return []
        return v

    @field_validator("sleep", "readiness", "training", "body", "adherence", mode="before")
    @classmethod
    def _normalize_nested(cls, v: Any) -> Any:
        if v is None:
            return {}
        return v


# --- Thresholds (data/config/thresholds.yaml) ---

class DeepWorkCfg(BaseModel):
    model_config = ConfigDict(extra="forbid")
    minimum_hours: float


class SleepCfg(BaseModel):
    model_config = ConfigDict(extra="allow")  # tolerate supplementary keys
    baseline_hours: float
    poor_sleep_duration_hours: float
    poor_sleep_hrv_ratio: float
    debt_window_days: int = 7
    debt_recovery_streak: int = 3
    ideal_range: list[float]
    poor_streak_alert: int = 3
    awake_min_warning: int | None = None
    nap_compensation_min: int | None = None
    deep_min_range: list[int] | None = None
    rem_min_range: list[int] | None = None
    hrv_warning_low: float | None = None


class ReadinessCfg(BaseModel):
    model_config = ConfigDict(extra="allow")
    hrv_rel_baseline_min: float | None = None
    load_ratio_overtraining: float | None = None
    tired_rate_warning: float | None = None


class EnergyCfg(BaseModel):
    model_config = ConfigDict(extra="allow")
    low_threshold: int
    warning_threshold: int


class FinanceCfg(BaseModel):
    model_config = ConfigDict(extra="allow")
    weekly_spend_alert: float
    daily_spend_alert: float | None = None
    savings_target_pct: float | None = None


class WealthCfg(BaseModel):
    # extra="allow" 是撒谎的：web/lib/report.ts 把 thresholds 声明为
    # Record<string, number>，而这里任何非 number 的值都能穿透（审计 §3.6 末）。
    model_config = ConfigDict(extra="forbid", json_schema_serialization_defaults_required=True)
    maturity_alert_days: int = 30
    maturity_critical_days: int = 7
    staleness_warn_days: int = 30
    price_stale_days: int = 7
    # FX 比持仓变得快得多，所以它有自己的保质期，不跟 staleness_warn_days 混用。
    fx_stale_days: int = 1
    regulatory_rules_stale_days: int = 365
    rate_edge_min_pct: float = 0.25
    cap_utilization_warn: float = 0.90


class CaffeineCfg(BaseModel):
    model_config = ConfigDict(extra="allow")
    cutoff_time: str
    late_cutoff_time: str


class LoggingDefaultsCfg(BaseModel):
    """Baselines used to resolve *unfilled manual* fields (data/config/thresholds.yaml).

    Consumed by scripts/lib/defaults.py. Never applied to COROS blocks or body.*
    (see the三条边界 comment in thresholds.yaml), and never applied on the breaker
    path — alarms must fire on evidence, not on baselines.
    """
    model_config = ConfigDict(extra="forbid")
    enabled: bool = True
    effective_from: date | None = None
    energy_level: int | None = None
    mental_load: int | None = None
    deep_work_hours: float | None = None
    deep_work_hours_weekend: float | None = None
    caffeine_cutoff: str | None = None
    adherence: Literal["✅", "⚠️", "🔴"] | None = None
    daily_spend: float | None = None
    coverage_warn_ratio: float = 0.60
    adherence_drift_days: int


class BreakerCondition(BaseModel):
    model_config = ConfigDict(extra="forbid")
    metric: str
    operator: str
    value: float


class Breaker(BaseModel):
    """A threshold rule. Legacy action metadata remains readable for existing configs."""
    model_config = ConfigDict(extra="allow")
    name: str
    description: str | None = None
    condition: BreakerCondition
    actions: list[str] = Field(default_factory=list)
    enforcement: Literal["auto", "advisory"] = "advisory"


class ScoringFormula(BaseModel):
    """One scoring criterion. Supports proportional / threshold / inverse_proportional."""
    model_config = ConfigDict(extra="forbid")
    max_points: float
    formula: str  # "proportional" | "threshold" | "inverse_proportional"
    target: float | None = None
    target_hours: float | None = None
    thresholds: list[list[float]] | None = None  # [[cutoff, pts], ...]
    else_points: float = 0.0
    scale: float | None = None  # for inverse_proportional: fall-off span


class ScoringDim(BaseModel):
    model_config = ConfigDict(extra="allow")
    max_points: float
    criteria: dict[str, ScoringFormula] = Field(default_factory=dict)


class Scoring(BaseModel):
    model_config = ConfigDict(extra="allow")
    output_max: float
    health_max: float
    mental_max: float
    habits_max: float
    # optional deterministic rubric (D4)
    output: ScoringDim | None = None
    health: ScoringDim | None = None
    mental: ScoringDim | None = None
    habits: ScoringDim | None = None


class OfficeCollaborationCfg(BaseModel):
    """Opt-in execution and advisory-claim limits for the local team board."""
    model_config = ConfigDict(extra="forbid")
    enabled: bool
    lease_seconds: int = Field(ge=60, le=86400)
    turn_timeout_seconds: int = Field(ge=30, le=3600)
    max_parallel_teams: int = Field(ge=1, le=4)


class OfficeExecutionCfg(BaseModel):
    """Opt-in budgets for the web-owned writable Codex conversation."""
    model_config = ConfigDict(extra="forbid")
    enabled: bool
    poll_interval_ms: int = Field(ge=500, le=60000)
    max_prompt_chars: int = Field(ge=100, le=100000)
    max_messages: int = Field(ge=10, le=500)
    max_message_chars: int = Field(ge=1000, le=100000)
    rpc_timeout_seconds: int = Field(ge=5, le=120)
    turn_timeout_seconds: int = Field(ge=30, le=3600)


class OfficePushCfg(BaseModel):
    """Phone push for agent waits (docs/design/office-attention-radar.md §4.2).

    The topic is the only access control on a public ntfy server: keep it random
    and private. Pushed text is fixed; no session, path or command is sent.
    """
    model_config = ConfigDict(extra="forbid")
    enabled: bool = False
    server: str = Field(default="https://ntfy.sh", pattern=r"^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$")
    topic: str = Field(pattern=r"^[A-Za-z0-9_-]{20,64}$")
    # A permission prompt answered within this many seconds is not pushed.
    approval_delay_seconds: int = Field(default=90, ge=10, le=3600)
    # Also push Claude Code's own idle_prompt (turn ended, about 60 s without input).
    idle_turns: bool = True
    # Push once when a new Warning/Critical item enters the Finance attention list
    # (scripts/finance_push.py, run at Claude Code SessionStart). Fixed text only.
    finance_attention: bool = True


class OfficeContentPipelineCfg(BaseModel):
    """Autonomous Content Lab runs (docs/design/office-content-lab.md, autonomy revision).

    Off by default: enabling lets an approved idea start a headless `claude -p` run.
    """
    model_config = ConfigDict(extra="forbid")
    enabled: bool = False
    timeout_seconds: int = Field(default=2700, ge=300, le=10800)
    max_budget_usd: float | None = Field(default=None, gt=0, le=100)
    model: str | None = Field(default=None, pattern=r"^[a-z0-9.\-\[\]]{1,64}$")


class OfficeJudgeCfg(BaseModel):
    """AI value score for finished sessions on the agent board (docs/design/office-attention-radar.md §3.4).

    The owner chose an automatic judge over self-rating on 2026-12-14. Off by default: enabling sends a
    trimmed digest of each finished session to a headless `claude -p` call with no tools.
    """
    model_config = ConfigDict(extra="forbid")
    enabled: bool = False
    model: str = Field(default="claude-haiku-5-5", pattern=r"^[a-z0-9.\-\[\]]{1,64}$")
    max_per_run: int = Field(default=6, ge=1, le=50)
    digest_chars: int = Field(default=12000, ge=2000, le=100000)
    timeout_seconds: int = Field(default=120, ge=20, le=900)
    max_budget_usd: float = Field(default=0.10, gt=0, le=5)
    rejudge_after_seconds: int = Field(default=3600, ge=300, le=86400)


class OfficePriceCfg(BaseModel):
    """List price of one model in USD per million tokens (docs/design/office-attention-radar.md §3.1)."""
    model_config = ConfigDict(extra="forbid")
    input: float = Field(ge=0)
    output: float = Field(ge=0)
    cache_read: float = Field(ge=0)
    cache_write_5m: float = Field(ge=0)
    cache_write_1h: float = Field(ge=0)


class OfficeCfg(BaseModel):
    """Operational limits, explicitly configured in the owner's thresholds file."""
    model_config = ConfigDict(extra="forbid")
    poll_interval_ms: int = Field(ge=1000, le=60000)
    stale_after_seconds: int = Field(ge=10, le=86400)
    history_days: int = Field(ge=1, le=30)
    max_sessions: int = Field(ge=1, le=128)
    # /board reads every repo under home, so it gets its own, larger cap.
    board_max_sessions: int = Field(default=96, ge=1, le=256)
    max_candidates: int = Field(ge=1, le=2048)
    max_read_bytes: int = Field(ge=4096, le=16777216)
    max_record_bytes: int = Field(ge=4096, le=4194304)
    recent_events: int = Field(ge=1, le=50)
    # Attention radar (docs/design/office-attention-radar.md §6). Optional with
    # documented defaults so existing private thresholds keep validating.
    review_window_seconds: int = Field(default=1800, ge=60, le=86400)
    pending_tool_seconds: int = Field(default=45, ge=5, le=3600)
    wait_cap_seconds: int = Field(default=14400, ge=600, le=172800)
    max_segments: int = Field(default=120, ge=10, le=1000)
    wait_median_warning_seconds: int = Field(default=600, ge=60, le=86400)
    claude_enabled: bool = True
    # Model id -> list price. A session using an unlisted model shows tokens without a cost.
    prices: dict[str, OfficePriceCfg] = Field(default_factory=dict)
    collaboration: OfficeCollaborationCfg | None = None
    execution: OfficeExecutionCfg | None = None
    push: OfficePushCfg | None = None
    content_pipeline: OfficeContentPipelineCfg | None = None
    judge: OfficeJudgeCfg | None = None


class PresentationCfg(BaseModel):
    """Deck-lint limits (docs/presentation-guide.md § Visual acceptance)."""
    model_config = ConfigDict(extra="forbid")
    # Largest text on a content slide must be >= this multiple of its body size.
    focal_text_ratio: float = Field(ge=1.5, le=10)
    # A picture/chart covering >= this fraction of the slide counts as the focal element.
    focal_visual_min_area: float = Field(gt=0, lt=1)
    # A picture covering >= this fraction is a background, not a focal element or artwork.
    background_min_area: float = Field(gt=0, le=1)
    # Main body text (size carrying the most characters) must be at least this.
    body_min_pt: float = Field(ge=8, le=40)
    # Composition rhythm over content slides (cover and exempt slides excluded).
    rhythm_max_run: int = Field(ge=1, le=10)                # consecutive slides with one layout
    rhythm_max_share: float = Field(gt=0, le=1)             # fraction of content slides per layout
    rhythm_min_content_slides: int = Field(ge=2, le=50)     # share rule applies from this deck size


class SocialPostsCfg(BaseModel):
    """Platform limits for the caption lint in scripts/phone_post.py (xhs-curate-post skill)."""
    model_config = ConfigDict(extra="forbid")
    ig_caption_max_chars: int = Field(ge=1)
    ig_hashtags_max: int = Field(ge=0)        # Instagram caps hashtags at 5 since 2025-12
    ig_carousel_max_images: int = Field(ge=1)
    threads_max_chars: int = Field(ge=1)
    threads_max_images: int = Field(ge=1)
    x_weighted_max: int = Field(ge=1)         # CJK and emoji count 2
    x_images_per_post: int = Field(ge=1)


class Thresholds(BaseModel):
    model_config = ConfigDict(extra="forbid")
    owner_configured: Literal[True]
    deep_work: DeepWorkCfg
    sleep: SleepCfg
    energy: EnergyCfg
    finance: FinanceCfg
    wealth: WealthCfg = Field(default_factory=WealthCfg)
    caffeine: CaffeineCfg
    readiness: ReadinessCfg | None = None
    logging_defaults: LoggingDefaultsCfg = Field(default_factory=LoggingDefaultsCfg)
    circuit_breakers: list[Breaker] = Field(default_factory=list)
    scoring: Scoring
    office: OfficeCfg | None = None
    presentation: PresentationCfg | None = None
    social_posts: SocialPostsCfg | None = None


def parse_date_from_filename(path: Path) -> date:
    return date.fromisoformat(path.stem)
