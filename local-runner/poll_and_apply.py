"""
Databricks Place - Local Claude Code Runner

Polls Delta tables for new mega-prompts and feeds them to Claude Code
to apply changes to the main app, then deploys.

Usage:
    python poll_and_apply.py --profile azure-fe-east --app-dir ../src/main-app --app-name databricks-place-main
"""

import argparse
import subprocess
import time
from datetime import datetime
from pathlib import Path

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState

CATALOG = "alex_feng"
SCHEMA = "databricks_place"


def execute_sql(ws: WorkspaceClient, warehouse_id: str, sql: str) -> list[dict]:
    response = ws.statement_execution.execute_statement(
        statement=sql,
        warehouse_id=warehouse_id,
        catalog=CATALOG,
        schema=SCHEMA,
        wait_timeout="50s",
    )
    if response.status.state != StatementState.SUCCEEDED:
        raise RuntimeError(f"SQL failed: {response.status.error}")
    if response.manifest is None or response.result is None:
        return []
    columns = [col.name for col in response.manifest.schema.columns]
    rows = []
    if response.result.data_array:
        for row_data in response.result.data_array:
            rows.append(dict(zip(columns, row_data)))
    return rows


def find_warehouse(ws: WorkspaceClient) -> str:
    warehouses = list(ws.warehouses.list())
    for wh in warehouses:
        if wh.state and wh.state.value == "RUNNING":
            return wh.id
    if warehouses:
        return warehouses[0].id
    raise RuntimeError("No SQL warehouses found")


def fetch_pending_mega_prompt(ws: WorkspaceClient, wh_id: str) -> dict | None:
    rows = execute_sql(ws, wh_id, f"""
        SELECT id, prompt_text FROM {CATALOG}.{SCHEMA}.mega_prompts
        WHERE status = 'pending'
        ORDER BY created_at ASC LIMIT 1
    """)
    if not rows:
        return None
    mega_id = rows[0]["id"]
    execute_sql(ws, wh_id, f"""
        UPDATE {CATALOG}.{SCHEMA}.mega_prompts
        SET status = 'in_progress' WHERE id = {mega_id}
    """)
    return {"id": int(mega_id), "prompt_text": rows[0]["prompt_text"]}


def run_claude_code(prompt: str, app_dir: str) -> tuple[bool, str]:
    full_prompt = (
        f"Apply the following changes to this React + FastAPI (APX) application. "
        f"After making changes, verify there are no type errors or lint issues. "
        f"Do NOT deploy the app — just make the code changes.\n\n"
        f"--- CHANGES TO APPLY ---\n{prompt}"
    )
    try:
        result = subprocess.run(
            ["claude", "-p", full_prompt, "--dangerously-skip-permissions"],
            capture_output=True, text=True, timeout=300,
            cwd=app_dir,
        )
        output = result.stdout + result.stderr
        return result.returncode == 0, output
    except subprocess.TimeoutExpired:
        return False, "Claude Code timed out after 5 minutes"
    except FileNotFoundError:
        return False, "Claude Code CLI not found. Install it first."


def deploy_app(app_name: str, app_dir: str, profile: str) -> tuple[bool, str]:
    try:
        result = subprocess.run(
            ["databricks", "apps", "deploy", app_name,
             "--source-code-path", app_dir, "-p", profile],
            capture_output=True, text=True, timeout=300,
        )
        output = result.stdout + result.stderr
        return result.returncode == 0, output
    except subprocess.TimeoutExpired:
        return False, "Deployment timed out after 5 minutes"


def update_mega_prompt_status(ws: WorkspaceClient, wh_id: str, mega_id: int, status: str, error: str | None = None):
    if status == "applied":
        execute_sql(ws, wh_id, f"""
            UPDATE {CATALOG}.{SCHEMA}.mega_prompts
            SET status = 'applied', applied_at = current_timestamp()
            WHERE id = {mega_id}
        """)
    else:
        escaped = (error or "")[:2000].replace("'", "''")
        execute_sql(ws, wh_id, f"""
            UPDATE {CATALOG}.{SCHEMA}.mega_prompts
            SET status = 'failed', error_message = '{escaped}'
            WHERE id = {mega_id}
        """)


def main():
    parser = argparse.ArgumentParser(description="Databricks Place - Local Claude Code Runner")
    parser.add_argument("--profile", default="azure-fe-east", help="Databricks CLI profile")
    parser.add_argument("--app-dir", default="../src/main-app", help="Path to the main app source")
    parser.add_argument("--app-name", default="databricks-place-main", help="Databricks app name")
    parser.add_argument("--poll-interval", type=int, default=30, help="Seconds between polls")
    parser.add_argument("--once", action="store_true", help="Process one mega-prompt and exit")
    args = parser.parse_args()

    app_dir = str(Path(args.app_dir).resolve())
    print(f"Databricks Place Runner")
    print(f"  Profile: {args.profile}")
    print(f"  App dir: {app_dir}")
    print(f"  App name: {args.app_name}")
    print(f"  Poll interval: {args.poll_interval}s")
    print()

    ws = WorkspaceClient(profile=args.profile)
    wh_id = find_warehouse(ws)
    print(f"  Warehouse: {wh_id}")
    print()

    while True:
        try:
            mega = fetch_pending_mega_prompt(ws, wh_id)

            if not mega:
                if args.once:
                    print("No pending mega-prompts. Exiting (--once mode).")
                    break
                print(f"[{datetime.now().strftime('%H:%M:%S')}] No pending mega-prompts. Sleeping {args.poll_interval}s...")
                time.sleep(args.poll_interval)
                continue

            mega_id = mega["id"]
            print(f"\n{'='*60}")
            print(f"Processing mega-prompt #{mega_id}")
            print(f"{'='*60}")
            print(f"Prompt preview: {mega['prompt_text'][:200]}...")
            print()

            print("Running Claude Code...")
            success, output = run_claude_code(mega["prompt_text"], app_dir)
            print(f"Claude Code {'succeeded' if success else 'FAILED'}")
            if not success:
                print(f"Error output:\n{output[:500]}")
                update_mega_prompt_status(ws, wh_id, mega_id, "failed", output[:2000])
                if args.once:
                    break
                continue

            print("Deploying app...")
            deploy_ok, deploy_output = deploy_app(args.app_name, app_dir, args.profile)
            if deploy_ok:
                print("Deployment successful!")
                update_mega_prompt_status(ws, wh_id, mega_id, "applied")
            else:
                print(f"Deployment FAILED:\n{deploy_output[:500]}")
                update_mega_prompt_status(ws, wh_id, mega_id, "failed", f"Deploy error: {deploy_output[:2000]}")

            if args.once:
                break

        except KeyboardInterrupt:
            print("\nShutting down.")
            break
        except Exception as e:
            print(f"Error: {e}")
            time.sleep(args.poll_interval)


if __name__ == "__main__":
    main()
