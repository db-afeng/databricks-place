"""Delta table data access layer for the prompt app."""

from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Generator

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState


CATALOG = os.environ.get("DATABRICKS_CATALOG", "alex_feng")
SCHEMA = os.environ.get("DATABRICKS_SCHEMA", "databricks_place")
WAREHOUSE_ID = os.environ.get("DATABRICKS_WAREHOUSE_ID", "")


def _fqn(table: str) -> str:
    return f"{CATALOG}.{SCHEMA}.{table}"


def execute_sql(ws: WorkspaceClient, sql: str, params: list | None = None) -> list[dict]:
    """Execute a SQL statement via the Databricks Statement Execution API and return rows as dicts."""
    response = ws.statement_execution.execute_statement(
        statement=sql,
        warehouse_id=WAREHOUSE_ID,
        catalog=CATALOG,
        schema=SCHEMA,
        wait_timeout="50s",
        parameters=params,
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
