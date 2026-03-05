import os

from fastapi import HTTPException
from openai import OpenAI

from .core import Dependencies, create_router
from .lakebase import execute_sql, _fqn
from .models import MegaPromptOut, PromptIn, PromptOut, StatsOut, TriggerJobOut, VersionOut
from .safety import check_safety

MEGA_PROMPT_JOB_ID = os.environ.get("MEGA_PROMPT_JOB_ID", "")

router = create_router()


def _openai_client(ws) -> OpenAI:
    headers = ws.config.authenticate()
    token = headers["Authorization"].removeprefix("Bearer ")
    return OpenAI(
        api_key=token,
        base_url=f"{ws.config.host}/serving-endpoints",
    )


@router.get("/version", response_model=VersionOut, operation_id="version")
async def version():
    return VersionOut.from_metadata()


@router.post("/prompts", response_model=PromptOut, operation_id="submitPrompt")
def submit_prompt(submission: PromptIn, ws: Dependencies.Client):
    text = submission.prompt_text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Prompt text cannot be empty")

    client = _openai_client(ws)
    is_safe, filter_reason = check_safety(client, text)

    if is_safe:
        execute_sql(ws, f"""
            INSERT INTO {_fqn('prompts')} (prompt_text, submitted_at, status, is_malicious)
            VALUES ('{text.replace("'", "''")}', current_timestamp(), 'pending', false)
        """)
        execute_sql(ws, f"""
            UPDATE {_fqn('stats')}
            SET total_prompts = total_prompts + 1, last_updated = current_timestamp()
            WHERE id = 1
        """)
    else:
        execute_sql(ws, f"""
            INSERT INTO {_fqn('prompts')} (prompt_text, submitted_at, status, is_malicious, filter_reason)
            VALUES ('{text.replace("'", "''")}', current_timestamp(), 'filtered', true,
                    '{(filter_reason or "").replace("'", "''")}')
        """)
        execute_sql(ws, f"""
            UPDATE {_fqn('stats')}
            SET total_prompts = total_prompts + 1, filtered_prompts = filtered_prompts + 1,
                last_updated = current_timestamp()
            WHERE id = 1
        """)

    rows = execute_sql(ws, f"""
        SELECT id, prompt_text, submitted_at, status, is_malicious
        FROM {_fqn('prompts')}
        ORDER BY id DESC LIMIT 1
    """)
    r = rows[0]
    return PromptOut(
        id=int(r["id"]),
        prompt_text=r["prompt_text"],
        submitted_at=r["submitted_at"] or "",
        status=r["status"] or "pending",
        is_malicious=r["is_malicious"] == "true",
    )


@router.get("/prompts", response_model=list[PromptOut], operation_id="listPrompts")
def list_prompts(ws: Dependencies.Client, status: str | None = None, limit: int = 50):
    if status:
        rows = execute_sql(ws, f"""
            SELECT id, prompt_text, submitted_at, status, is_malicious
            FROM {_fqn('prompts')} WHERE status = '{status}'
            ORDER BY submitted_at DESC LIMIT {limit}
        """)
    else:
        rows = execute_sql(ws, f"""
            SELECT id, prompt_text, submitted_at, status, is_malicious
            FROM {_fqn('prompts')}
            ORDER BY submitted_at DESC LIMIT {limit}
        """)

    return [
        PromptOut(
            id=int(r["id"]),
            prompt_text=r["prompt_text"],
            submitted_at=r["submitted_at"] or "",
            status=r["status"] or "pending",
            is_malicious=r["is_malicious"] == "true",
        )
        for r in rows
    ]


@router.get("/stats", response_model=StatsOut, operation_id="getStats")
def get_stats(ws: Dependencies.Client):
    rows = execute_sql(ws, f"SELECT total_prompts, filtered_prompts, iterations_completed FROM {_fqn('stats')} WHERE id = 1")
    pending_rows = execute_sql(ws, f"SELECT COUNT(*) as cnt FROM {_fqn('prompts')} WHERE status = 'pending'")

    r = rows[0] if rows else {"total_prompts": "0", "filtered_prompts": "0", "iterations_completed": "0"}
    pending = int(pending_rows[0]["cnt"]) if pending_rows else 0

    return StatsOut(
        total_prompts=int(r["total_prompts"]),
        filtered_prompts=int(r["filtered_prompts"]),
        iterations_completed=int(r["iterations_completed"]),
        pending_prompts=pending,
    )


@router.post("/trigger-mega-prompt", response_model=TriggerJobOut, operation_id="triggerMegaPrompt")
def trigger_mega_prompt(ws: Dependencies.Client):
    if not MEGA_PROMPT_JOB_ID:
        raise HTTPException(status_code=500, detail="MEGA_PROMPT_JOB_ID not configured")

    run = ws.jobs.run_now(job_id=int(MEGA_PROMPT_JOB_ID))
    return TriggerJobOut(run_id=run.run_id, status="triggered")


@router.get("/mega-prompts/latest", response_model=MegaPromptOut | None, operation_id="getLatestMegaPrompt")
def get_latest_mega_prompt(ws: Dependencies.Client):
    rows = execute_sql(ws, f"""
        SELECT id, prompt_text, created_at, status
        FROM {_fqn('mega_prompts')}
        ORDER BY created_at DESC LIMIT 1
    """)
    if not rows:
        return None
    r = rows[0]
    return MegaPromptOut(
        id=int(r["id"]),
        prompt_text=r["prompt_text"],
        created_at=r["created_at"] or "",
        status=r["status"] or "pending",
    )
