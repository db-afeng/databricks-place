from pydantic import BaseModel, Field

from .. import __version__


class VersionOut(BaseModel):
    version: str

    @classmethod
    def from_metadata(cls):
        return cls(version=__version__)


class PromptIn(BaseModel):
    prompt_text: str = Field(..., min_length=1, max_length=2000)


class PromptOut(BaseModel):
    id: int
    prompt_text: str
    submitted_at: str
    status: str
    is_malicious: bool


class StatsOut(BaseModel):
    total_prompts: int
    filtered_prompts: int
    iterations_completed: int
    pending_prompts: int


class TriggerJobOut(BaseModel):
    run_id: int
    status: str


class MegaPromptOut(BaseModel):
    id: int
    prompt_text: str
    created_at: str
    status: str
