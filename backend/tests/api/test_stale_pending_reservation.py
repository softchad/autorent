"""Laiku nepatvirtinta rezervacija: darbuotojas ją gali atšaukti, o automobilis tada atlaisvinamas."""
from datetime import date, datetime, timedelta, timezone

import pytest
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.models.reservation import Reservation
from app.services import availability_service, booking_rules
from tests.helpers import API, book_customer_car, db_car, freeze_time, register_customer

PICKUP = date(2026, 12, 3)
END = PICKUP + timedelta(days=4)
BEFORE_ALL = datetime(2026, 11, 25, 9, tzinfo=timezone.utc)


def _pickup(hour):
    return booking_rules.pickup_moment_utc(PICKUP, hour)


@pytest.fixture(autouse=True)
def savepoint_requests(client, db_session):
    # Kaip book_customer_car: endpoint'o rollback neturi ištrinti bendros modulio transakcijos duomenų.
    overrides = client.app.dependency_overrides
    previous = overrides[get_db]

    def get_request_session():
        with Session(bind=db_session.connection(), join_transaction_mode="create_savepoint") as session:
            yield session

    overrides[get_db] = get_request_session
    yield
    overrides[get_db] = previous
    db_session.expire_all()


@pytest.fixture
def pending(client, db_session, monkeypatch):
    freeze_time(monkeypatch, BEFORE_ALL)
    owner = register_customer(client)
    car = db_car(db_session, kaina_parai=50)

    def make(status="laukia", hour=None):
        row = Reservation(
            kliento_id=owner["kliento_id"], automobilio_id=car.automobilio_id,
            rezervacijos_pradzia=PICKUP, rezervacijos_pabaiga=END, busena=status, paemimo_valanda=hour,
        )
        db_session.add(row)
        db_session.commit()
        return row

    return owner, car, make


def _public_ids(client, date_from, date_to):
    response = client.get(
        f"{API}/public/cars", params={"date_from": date_from.isoformat(), "date_to": date_to.isoformat()},
    )
    assert response.status_code == 200, response.text
    return {car["automobilio_id"] for car in response.json()}


def _cancel(client, auth_headers, rid, reason="Klientas neatvyko."):
    return client.put(
        f"{API}/reservations/{rid}", json={"busena": "atšaukta", "atsaukimo_priezastis": reason}, headers=auth_headers,
    )


@pytest.mark.parametrize("hour", [None, 15])
@pytest.mark.parametrize("offset", [timedelta(minutes=-1), timedelta(0), timedelta(hours=3)])
def test_staff_can_cancel_pending_before_at_and_after_pickup(
    client, db_session, auth_headers, pending, monkeypatch, hour, offset,
):
    _, _, make = pending
    reservation = make(hour=hour)
    freeze_time(monkeypatch, _pickup(hour) + offset)
    expected_stage = "laukia_patvirtinimo" if offset < timedelta(0) else "nepatvirtinta_laiku"
    rid = reservation.rezervacijos_id
    assert client.get(f"{API}/reservations/{rid}", headers=auth_headers).json()["etapas"] == expected_stage

    response = _cancel(client, auth_headers, rid)

    assert response.status_code == 200, response.text
    data = response.json()
    assert (data["busena"], data["etapas"], data["atsaukimo_tipas"]) == ("atšaukta", "atsaukta", "darbuotojas")
    assert data["atsaukimo_mokestis"] == 0
    assert data["atsaukimo_priezastis"] == "Klientas neatvyko."
    # Istorija išlieka: įrašas neištrintas, datos nepakeistos.
    assert (data["rezervacijos_pradzia"], data["rezervacijos_pabaiga"]) == (PICKUP.isoformat(), END.isoformat())


def test_stale_pending_blocks_car_until_staff_cancels(client, db_session, auth_headers, pending, monkeypatch):
    _, car, make = pending
    reservation = make()
    freeze_time(monkeypatch, _pickup(None) + timedelta(hours=3))
    rest_from, rest_to = PICKUP + timedelta(days=1), END
    assert availability_service.car_has_conflict(db_session, car.automobilio_id, rest_from, rest_to)
    assert car.automobilio_id not in _public_ids(client, rest_from, rest_to)
    other = register_customer(client)
    period = {"automobilio_id": car.automobilio_id, "date_from": rest_from.isoformat(), "date_to": rest_to.isoformat()}
    assert client.post(f"{API}/customer/holds", json=period, headers=other["headers"]).status_code == 409

    assert _cancel(client, auth_headers, reservation.rezervacijos_id).status_code == 200

    assert not availability_service.car_has_conflict(db_session, car.automobilio_id, rest_from, rest_to)
    assert car.automobilio_id in _public_ids(client, rest_from, rest_to)
    booked = book_customer_car(client, db_session, other["headers"], period, pickup_hour=14)
    assert booked.status_code == 201, booked.text
    assert booked.json()["etapas"] == "laukia_patvirtinimo"


def test_rejected_cancellation_leaves_car_blocked(client, db_session, auth_headers, pending, monkeypatch):
    _, car, make = pending
    reservation = make()
    freeze_time(monkeypatch, _pickup(None) + timedelta(hours=3))

    assert _cancel(client, auth_headers, reservation.rezervacijos_id, reason="   ").status_code == 422

    db_session.expire_all()
    assert (reservation.busena, reservation.atsaukimo_tipas) == ("laukia", None)
    assert availability_service.car_has_conflict(db_session, car.automobilio_id, PICKUP + timedelta(days=1), END)


@pytest.mark.parametrize("offset", [timedelta(0), timedelta(hours=3)])
def test_started_confirmed_rental_stays_protected(client, db_session, auth_headers, pending, monkeypatch, offset):
    _, car, make = pending
    reservation = make(status="patvirtinta")
    freeze_time(monkeypatch, _pickup(None) + offset)

    response = _cancel(client, auth_headers, reservation.rezervacijos_id)

    assert response.status_code == 409
    assert response.json()["detail"] == "Šios rezervacijos atšaukti nebegalima."
    db_session.expire_all()
    assert reservation.busena == "patvirtinta"
    assert availability_service.car_has_conflict(db_session, car.automobilio_id, PICKUP + timedelta(days=1), END)


def test_customer_still_cannot_cancel_stale_pending(client, db_session, pending, monkeypatch):
    owner, _, make = pending
    reservation = make()
    freeze_time(monkeypatch, _pickup(None) + timedelta(hours=3))
    rid = reservation.rezervacijos_id

    detail = client.get(f"{API}/customer/reservations/{rid}", headers=owner["headers"]).json()
    assert detail["etapas"] == "nepatvirtinta_laiku"
    assert "atsaukti" not in detail["veiksmai"]
    response = client.post(
        f"{API}/customer/reservations/{rid}/cancel", json={"tiketinas_mokestis": 0}, headers=owner["headers"],
    )
    assert response.status_code == 409
    db_session.expire_all()
    assert reservation.busena == "laukia"
