"""Pytest CRUD smoke test for dto/employee.py against local Postgres."""

from __future__ import annotations

import time

from dto import employee


def test_crud_smoke() -> None:
    ts = int(time.time())
    test_name = f"test_user_{ts}"
    emp_id = ts % 1_000_000_000
    dept_initial = f"D{ts % 10000}"
    dept_updated = f"{dept_initial}_UPDATED"

    # Best-effort cleanup in case a prior run left data behind.
    employee.delete_data(test_name)

    employee.insert_data(emp_id, test_name, dept_initial)
    created = employee.read_data(test_name)
    assert created is not None, "Expected user to be inserted."
    assert created["emp_id"] == emp_id, "Inserted emp_id mismatch."
    assert created["dept_id"] == dept_initial, "Inserted dept_id mismatch."

    employee.update_data(test_name, dept_updated)
    updated = employee.read_data(test_name)
    assert updated is not None, "Expected user to exist after update."
    assert updated["dept_id"] == dept_updated, "Updated dept_id mismatch."

    employee.delete_data(test_name)
    deleted = employee.read_data(test_name)
    assert deleted is None, "Expected user to be deleted."

    print("CRUD smoke test passed.")
