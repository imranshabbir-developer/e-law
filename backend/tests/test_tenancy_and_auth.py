import pytest

from apps.accounts.models import User, UserRole
from apps.cases.models import Case
from apps.tenancy.models import FirmStatus
from tests.conftest import auth_client


@pytest.mark.django_db
def test_signup_creates_firm_and_admin():
    client = __import__("rest_framework.test", fromlist=["APIClient"]).APIClient()
    resp = client.post(
        "/api/auth/signup/",
        {
            "firm_name": "New Firm LLP",
            "first_name": "Sara",
            "username": "sara_admin",
            "email": "sara@example.com",
            "password": "Passw0rd!",
        },
        format="json",
    )
    assert resp.status_code == 201
    assert resp.data["user"]["role"] == UserRole.FIRM_ADMIN
    assert User.objects.filter(username="sara_admin", firm__name="New Firm LLP").exists()


@pytest.mark.django_db
def test_tenant_isolation(admin_a, admin_b, province, district, court_level, court, category, stage):
    client_a = auth_client(admin_a)
    client_b = auth_client(admin_b)
    payload = {
        "title": "A vs B",
        "category": category.id,
        "province": province.id,
        "district": district.id,
        "court_level": court_level.id,
        "court": court.id,
        "side_represented": "Plaintiff",
        "assigned_advocate": admin_a.id,
        "current_stage": stage.id,
        "next_hearing_date": "2026-04-01",
        "parties": [{"side": "our", "name": "A", "role": "Plaintiff"}],
    }
    r = client_a.post("/api/cases/", payload, format="json")
    assert r.status_code == 201, r.content
    case_id = r.data["id"]

    r2 = client_b.get(f"/api/cases/{case_id}/")
    assert r2.status_code == 404

    list_b = client_b.get("/api/cases/")
    ids = [c["id"] for c in list_b.data.get("results", list_b.data)]
    assert case_id not in ids


@pytest.mark.django_db
def test_junior_only_sees_assigned(
    admin_a, junior_a, province, district, court_level, court, category, stage
):
    other = User.objects.create_user(
        username="other_j",
        email="other_j@example.com",
        password="Passw0rd!",
        role=UserRole.JUNIOR,
        firm=admin_a.firm,
    )
    Case.objects.create(
        firm=admin_a.firm,
        title="Hidden",
        category=category,
        province=province,
        district=district,
        court_level=court_level,
        court=court,
        side_represented="Plaintiff",
        assigned_advocate=other,
        current_stage=stage,
        next_hearing_date="2026-04-02",
    )
    Case.objects.create(
        firm=admin_a.firm,
        title="Mine",
        category=category,
        province=province,
        district=district,
        court_level=court_level,
        court=court,
        side_represented="Plaintiff",
        assigned_advocate=junior_a,
        current_stage=stage,
        next_hearing_date="2026-04-02",
    )
    client = auth_client(junior_a)
    resp = client.get("/api/cases/")
    titles = [c["title"] for c in resp.data["results"]]
    assert "Mine" in titles
    assert "Hidden" not in titles


@pytest.mark.django_db
def test_suspended_firm_cannot_login(admin_a):
    admin_a.firm.status = FirmStatus.SUSPENDED
    admin_a.firm.save()
    client = __import__("rest_framework.test", fromlist=["APIClient"]).APIClient()
    resp = client.post(
        "/api/auth/login/",
        {"login": "admin_a", "password": "Passw0rd!"},
        format="json",
    )
    assert resp.status_code == 400
