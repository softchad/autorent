from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

from app.api.deps import get_current_user
from app.api.permissions import Perm, ROLE_PERMS
from app.models.extra import ReservationExtra
from app.models.reservation import Reservation
from app.services import rental_terms
from tests.helpers import API, db_car, ensure_extras, freeze_time, register_customer

NOW = datetime(2026, 11, 25, 9, tzinfo=timezone.utc)
PICKUP = date(2026, 12, 3)


@pytest.fixture
def booking(client, db_session, monkeypatch):
    freeze_time(monkeypatch, NOW)
    customer = register_customer(client)
    car = db_car(db_session, kaina_parai=50)
    reservation = Reservation(
        kliento_id=customer["kliento_id"],
        automobilio_id=car.automobilio_id,
        rezervacijos_pradzia=PICKUP,
        rezervacijos_pabaiga=PICKUP + timedelta(days=4),
        busena="laukia",
    )
    db_session.add(reservation)
    db_session.commit()
    return customer, reservation


@pytest.mark.parametrize("with_extra", [False, True])
def test_staff_views_match_customer_quote(client, db_session, auth_headers, booking, with_extra):
    customer, reservation = booking
    expected_extras = []
    timestamp = NOW.replace(tzinfo=None)
    if with_extra:
        extra = ensure_extras(db_session)["pilna_apsauga"]
        reservation.kaina_parai = 45
        reservation.paemimo_valanda = 17
        reservation.salygu_versija = rental_terms.TERMS_VERSION
        reservation.salygos_priimtos = timestamp
        db_session.add(ReservationExtra(
            rezervacijos_id=reservation.rezervacijos_id, paslaugos_id=extra.paslaugos_id, kaina_parai=10,
        ))
        db_session.commit()
        expected_extras = [{"kodas": extra.kodas, "pavadinimas": extra.pavadinimas, "kaina_parai": 10, "suma": 40}]

    rid = reservation.rezervacijos_id
    customer_response = client.get(f"{API}/customer/reservations/{rid}", headers=customer["headers"])
    assert customer_response.status_code == 200
    customer_data = customer_response.json()

    detail = client.get(f"{API}/reservations/{rid}", headers=auth_headers)
    listed = client.get(f"{API}/reservations/", headers=auth_headers)
    latest = client.get(f"{API}/reservations/latest", headers=auth_headers)
    assert detail.status_code == listed.status_code == latest.status_code == 200
    views = [detail.json(), *(next(item for item in response.json() if item["rezervacijos_id"] == rid)
                              for response in (listed, latest))]
    for data in views:
        assert data["paemimo_valanda"] == (17 if with_extra else None)
        assert data["paslaugos"] == expected_extras
        assert data["kaina_parai"] == (45 if with_extra else 50)
        assert data["dienu_skaicius"] == 4
        assert data["viso_kaina"] == (220 if with_extra else 200)
        assert data["salygu_versija"] == (rental_terms.TERMS_VERSION if with_extra else None)
        assert data["salygos_priimtos"] == (timestamp.isoformat() if with_extra else None)
        assert data["etapas"] == "laukia_patvirtinimo"
        assert data["atsaukimo_tipas"] is data["atsaukta"] is data["atsaukimo_mokestis"] is None
        for field in ("dienu_skaicius", "kaina_parai", "viso_kaina", "paslaugos", "etapas"):
            assert data[field] == customer_data[field]


@pytest.mark.parametrize("status", ["laukia", "patvirtinta"])
def test_staff_cancellation_is_visible_to_customer(client, db_session, auth_headers, booking, status):
    customer, reservation = booking
    reservation.busena = status
    db_session.commit()
    rid = reservation.rezervacijos_id
    url = f"{API}/reservations/{rid}"
    response = client.put(
        url, json={"busena": "atšaukta", "atsaukimo_priezastis": "  Automobilis sugedo.  "},
        headers=auth_headers,
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert (data["busena"], data["etapas"], data["atsaukimo_tipas"]) == ("atšaukta", "atsaukta", "darbuotojas")
    assert data["atsaukta"] == NOW.replace(tzinfo=None).isoformat()
    assert data["atsaukimo_mokestis"] is None
    assert data["atsaukimo_priezastis"] == "Automobilis sugedo."

    customer_data = client.get(f"{API}/customer/reservations/{rid}", headers=customer["headers"]).json()
    assert (customer_data["etapas"], customer_data["atsaukimo_tipas"]) == ("atsaukta", "darbuotojas")
    assert "atsaukimo_priezastis" not in customer_data
    assert client.put(url, json={"busena": "atšaukta"}, headers=auth_headers).status_code == 409
    assert client.get(url, headers=auth_headers).json()["atsaukta"] == data["atsaukta"]
    assert client.get(url, headers=auth_headers).json()["atsaukimo_priezastis"] == "Automobilis sugedo."


def test_staff_cancellation_reason_requires_cancellation_and_nonblank_text(client, auth_headers, booking):
    _, reservation = booking
    url = f"{API}/reservations/{reservation.rezervacijos_id}"
    assert client.put(url, headers=auth_headers, json={"atsaukimo_priezastis": "Gedimas"}).status_code == 409
    assert client.put(
        url, headers=auth_headers, json={"busena": "atšaukta", "atsaukimo_priezastis": "   "},
    ).status_code == 422
    assert client.get(url, headers=auth_headers).json()["atsaukimo_priezastis"] is None


@pytest.mark.parametrize(("status", "reason", "today"), [
    ("patvirtinta", None, PICKUP + timedelta(days=4)),
    ("patvirtinta", None, PICKUP),
    ("laukia", None, PICKUP),
    ("atšaukta", "klientas", NOW.date()),
    ("atšaukta", "isnuomota", NOW.date()),
])
def test_staff_cannot_cancel_outside_allowed_stages(
    client, db_session, auth_headers, booking, monkeypatch, status, reason, today,
):
    _, reservation = booking
    reservation.busena = status
    reservation.atsaukimo_tipas = reason
    db_session.commit()
    freeze_time(monkeypatch, datetime.combine(today, NOW.timetz()))

    update = {"busena": "atšaukta"}
    if status != "atšaukta":
        update.update(rezervacijos_pradzia="2027-01-03", rezervacijos_pabaiga="2027-01-07")
    response = client.put(
        f"{API}/reservations/{reservation.rezervacijos_id}",
        json=update,
        headers=auth_headers,
    )
    assert response.status_code == 409, response.text
    assert response.json()["detail"] == "Šios rezervacijos atšaukti nebegalima."
    db_session.refresh(reservation)
    assert (reservation.busena, reservation.atsaukimo_tipas, reservation.rezervacijos_pradzia) == (status, reason, PICKUP)


def test_edit_cancelled_reservation_with_unchanged_status(client, db_session, auth_headers, booking):
    _, reservation = booking
    reservation.busena = "atšaukta"
    reservation.atsaukimo_tipas = "klientas"
    reservation.atsaukta = NOW.replace(tzinfo=None)
    reservation.atsaukimo_mokestis = 10
    db_session.commit()
    new_end = PICKUP + timedelta(days=5)

    response = client.put(
        f"{API}/reservations/{reservation.rezervacijos_id}",
        json={
            "kliento_id": reservation.kliento_id,
            "automobilio_id": reservation.automobilio_id,
            "rezervacijos_pradzia": PICKUP.isoformat(),
            "rezervacijos_pabaiga": new_end.isoformat(),
            "busena": "atšaukta",
        },
        headers=auth_headers,
    )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["rezervacijos_pabaiga"] == new_end.isoformat()
    assert data["atsaukimo_tipas"] == "klientas"
    assert data["atsaukta"] == NOW.replace(tzinfo=None).isoformat()
    assert data["atsaukimo_mokestis"] == 10


def test_staff_reservation_permissions(client, booking, monkeypatch):
    customer, reservation = booking
    url = f"{API}/reservations/{reservation.rezervacijos_id}"
    assert client.get(url).status_code == 401
    assert client.put(url, json={"busena": "atšaukta"}, headers=customer["headers"]).status_code == 401

    monkeypatch.setitem(ROLE_PERMS, "Peržiūra", {Perm.VIEW})
    monkeypatch.setitem(client.app.dependency_overrides, get_current_user, lambda: SimpleNamespace(pareigos="Peržiūra"))
    assert client.get(url).status_code == 200
    assert client.get(f"{API}/reservations/999999").status_code == 404
    assert client.put(url, json={"busena": "atšaukta"}).status_code == 403
