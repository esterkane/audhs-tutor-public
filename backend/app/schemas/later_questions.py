from pydantic import BaseModel, Field


class LaterQuestions(BaseModel):
    """Delayed questions of one lesson that the learner has not answered yet."""

    skill_id: str
    title: str
    ready: int = Field(description="Open now")
    waiting: int = Field(description="Not open yet")
    unanswered: int = Field(description="Other questions to answer once before the wait starts")
    wait_days: int
    opens_at: str | None = Field(
        default=None,
        description="When the next waiting question opens; null before the wait starts",
    )


class LessonProgress(BaseModel):
    """First round of one lesson: each ordinary question once. Not a mastery score."""

    answered: int
    total: int
    later_ready: int = 0  # delayed questions that are open and unanswered


class LaterQuestionList(BaseModel):
    lessons: list[LaterQuestions]
