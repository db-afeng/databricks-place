-- Delta tables in alex_feng.databricks_place
-- Run these via Databricks SQL or a notebook

CREATE SCHEMA IF NOT EXISTS alex_feng.databricks_place;

CREATE TABLE IF NOT EXISTS alex_feng.databricks_place.prompts (
    id BIGINT GENERATED ALWAYS AS IDENTITY,
    prompt_text STRING NOT NULL,
    submitted_at TIMESTAMP,
    status STRING,
    iteration_id BIGINT,
    is_malicious BOOLEAN,
    filter_reason STRING
);

CREATE TABLE IF NOT EXISTS alex_feng.databricks_place.mega_prompts (
    id BIGINT GENERATED ALWAYS AS IDENTITY,
    prompt_text STRING NOT NULL,
    created_at TIMESTAMP,
    status STRING,
    prompt_ids ARRAY<BIGINT>,
    error_message STRING,
    applied_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alex_feng.databricks_place.stats (
    id BIGINT,
    total_prompts BIGINT,
    filtered_prompts BIGINT,
    iterations_completed BIGINT,
    last_updated TIMESTAMP
);

INSERT INTO alex_feng.databricks_place.stats (id, total_prompts, filtered_prompts, iterations_completed, last_updated)
VALUES (1, 0, 0, 0, current_timestamp());
