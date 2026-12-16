"""Skip a whole test file when the optional Supabase module repository is not cloned."""

import pytest

from app.integrations.supabase_project import SupabaseModuleMissing, project_module


def require_supabase_module() -> None:
    try:
        project_module()
    except SupabaseModuleMissing:
        pytest.skip("optional Supabase module is not installed", allow_module_level=True)
