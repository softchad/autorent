import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


def test_clean_demo_calendar():
    """Run immediately after loading schema, triggers and seed in a disposable database."""
    url = os.getenv("AUTORENT_DEMO_TEST_URL")
    if not url:
        pytest.skip("Nenurodyta paruošta demo testų bazė")
    assert (make_url(url).database or "").startswith("autorent_verify_")
    engine = create_engine(url)
    try:
        with engine.connect() as db:
            rows = db.execute(text("""
                SELECT kliento_id, automobilio_id, rezervacijos_pradzia, rezervacijos_pabaiga,
                       busena, automobilio_statusas
                FROM Rezervavimas JOIN Automobiliai USING (automobilio_id)
                WHERE busena IN ('laukia', 'patvirtinta')
                UNION ALL
                SELECT kliento_id, automobilio_id, nuomos_data, grazinimo_data,
                       uzsakymo_busena, automobilio_statusas
                FROM Uzsakymai JOIN Automobiliai USING (automobilio_id)
                WHERE uzsakymo_busena IN ('vykdoma', 'patvirtinta', 'laukiama')
            """)).all()
            today = db.scalar(text("SELECT CURDATE()"))
    finally:
        engine.dispose()

    assert any(row[4] == "laukia" for row in rows)
    assert any(row[4] == "patvirtinta" and row[2] == today for row in rows)
    for i, row in enumerate(rows):
        assert row[5] not in {"servise", "remonte"}
        for other in rows[:i]:
            if row[2] < other[3] and other[2] < row[3]:
                assert row[0] != other[0] and row[1] != other[1], (row, other)
