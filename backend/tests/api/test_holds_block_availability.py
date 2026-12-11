"""Aktyvus laikymas turi blokuoti automobilį visuose keliuose: svetainės rezervacija, darbuotojų portalas, katalogas, kalendorius."""
from datetime import date, datetime, time, timedelta, timezone

import pytest

from app.models.client import Client
from app.models.employee import Employee
from app.models.order import Order
from app.services import availability_service, hold_service
from tests.helpers import API, book_customer_car, ensure_location, freeze_time, make_car, register_customer

BASE_DAY = date.today()
START = BASE_DAY + timedelta(days=7)
END = START + timedelta(days=4)
NOW = datetime.combine(BASE_DAY, time(9), tzinfo=timezone.utc)
FROM, TO = START.isoformat(), END.isoformat()


@pytest.fixture(autouse=True)
def setup(db_session, monkeypatch):
    ensure_location(db_session, 1)
    freeze_time(monkeypatch, NOW)


def _hold(db_session, customer, car_id):
    row = db_session.query(Client).filter_by(kliento_id=customer["kliento_id"]).first()
    return hold_service.create_hold(db_session, row, car_id, START, END)


def _book(client, db_session, customer, car_id):
    return book_customer_car(client, db_session, customer["headers"], {"automobilio_id": car_id, "date_from": FROM, "date_to": TO})


def test_customer_booking_is_blocked_by_other_customers_hold(client, db_session, auth_headers):
    car_id = make_car(client, auth_headers)
    holder, other = register_customer(client), register_customer(client)
    _hold(db_session, holder, car_id)

    resp = _book(client, db_session, other, car_id)

    assert resp.status_code == 409


def test_own_hold_does_not_block_own_customer_booking(client, db_session, auth_headers):
    car_id = make_car(client, auth_headers)
    holder = register_customer(client)
    _hold(db_session, holder, car_id)

    resp = _book(client, db_session, holder, car_id)

    assert resp.status_code == 201, resp.text


def test_customer_booking_works_again_after_hold_expires(client, db_session, auth_headers, monkeypatch):
    car_id = make_car(client, auth_headers)
    holder, other = register_customer(client), register_customer(client)
    _hold(db_session, holder, car_id)

    freeze_time(monkeypatch, NOW + timedelta(minutes=hold_service.HOLD_MINUTES + 1))
    resp = _book(client, db_session, other, car_id)

    assert resp.status_code == 201, resp.text


def test_staff_reservation_is_blocked_by_hold(client, db_session, auth_headers):
    car_id = make_car(client, auth_headers)
    holder, other = register_customer(client), register_customer(client)
    _hold(db_session, holder, car_id)

    resp = client.post(
        f"{API}/reservations/",
        json={
            "kliento_id": other["kliento_id"], "automobilio_id": car_id,
            "rezervacijos_pradzia": FROM, "rezervacijos_pabaiga": TO, "busena": "patvirtinta",
        },
        headers=auth_headers,
    )

    assert resp.status_code == 409


def test_held_car_is_hidden_from_catalogue_for_those_dates(client, db_session, auth_headers):
    car_id = make_car(client, auth_headers)
    _hold(db_session, register_customer(client), car_id)

    listed = client.get(f"{API}/public/cars", params={"date_from": FROM, "date_to": TO}).json()
    other_dates = client.get(f"{API}/public/cars", params={
        "date_from": (START + timedelta(days=9)).isoformat(), "date_to": (START + timedelta(days=11)).isoformat(),
    }).json()

    assert car_id not in [car["automobilio_id"] for car in listed]
    assert car_id in [car["automobilio_id"] for car in other_dates]


def test_car_detail_reports_held_car_as_not_free(client, db_session, auth_headers):
    car_id = make_car(client, auth_headers)
    _hold(db_session, register_customer(client), car_id)

    body = client.get(f"{API}/public/cars/{car_id}", params={"date_from": FROM, "date_to": TO}).json()

    assert body["laisvas_pasirinktu_laikotarpiu"] is False


def test_calendar_includes_hold_only_while_active(client, db_session, auth_headers, monkeypatch):
    car_id = make_car(client, auth_headers)
    _hold(db_session, register_customer(client), car_id)

    def can_start():
        response = client.get(
            f"{API}/public/cars/{car_id}/calendar", params={"metai": START.year, "menuo": START.month}
        )
        assert response.status_code == 200, response.text
        return next(day["galima_pradeti"] for day in response.json()["dienos"] if day["data"] == FROM)

    assert not can_start()
    freeze_time(monkeypatch, NOW + timedelta(minutes=hold_service.HOLD_MINUTES + 1))
    assert can_start()


@pytest.mark.parametrize("days_overdue", [0, 2])
def test_unreturned_car_is_busy_today_and_tomorrow(client, db_session, auth_headers, days_overdue):
    car_id = make_car(client, auth_headers)
    customer = register_customer(client)
    order = Order(
        kliento_id=customer["kliento_id"],
        automobilio_id=car_id,
        darbuotojo_id=db_session.query(Employee.darbuotojo_id).first()[0],
        nuomos_data=BASE_DAY - timedelta(days=4),
        grazinimo_data=BASE_DAY - timedelta(days=days_overdue),
        paemimo_vietos_id=1,
        grazinimo_vietos_id=1,
        bendra_kaina=80,
        uzsakymo_busena="vykdoma",
    )
    db_session.add(order)
    db_session.commit()
    tomorrow = BASE_DAY + timedelta(days=1)
    day_after = BASE_DAY + timedelta(days=2)

    def listed_ids(path, start, end):
        result = client.get(
            f"{API}/{path}", headers=auth_headers, params={"date_from": start.isoformat(), "date_to": end.isoformat()}
        )
        assert result.status_code == 200, result.text
        return {car["automobilio_id"] for car in result.json()}

    for start, end in [(BASE_DAY, tomorrow), (tomorrow, day_after)]:
        assert car_id not in listed_ids("public/cars", start, end)
        assert car_id not in listed_ids("cars/available", start, end)
        assert car_id in availability_service.get_busy_car_ids(db_session, start, end)
        assert availability_service.car_has_conflict(db_session, car_id, start, end)
        assert availability_service.get_busy_ranges_for_car(db_session, car_id, start, end) == [
            (order.nuomos_data, day_after)
        ]
    assert car_id not in availability_service.get_busy_car_ids(db_session, day_after, day_after + timedelta(days=1))

    completed = client.put(
        f"{API}/orders/{order.uzsakymo_id}", headers=auth_headers, json={"uzsakymo_busena": "užbaigta"}
    )
    assert completed.status_code == 200, completed.text
    assert car_id in listed_ids("public/cars", BASE_DAY, day_after)
    assert car_id in listed_ids("cars/available", BASE_DAY, day_after)
    assert car_id not in availability_service.get_busy_car_ids(db_session, BASE_DAY, day_after)
    assert not availability_service.car_has_conflict(db_session, car_id, BASE_DAY, day_after)
    assert not availability_service.get_busy_ranges_for_car(db_session, car_id, BASE_DAY, day_after)
