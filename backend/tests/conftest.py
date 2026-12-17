import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User, UserRole
from apps.masterdata.models import (
    CaseCategory,
    CaseStage,
    Court,
    CourtLevel,
    District,
    HearingOutcome,
    Province,
)
from apps.tenancy.models import Firm


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def province(db):
    return Province.objects.create(name="Punjab", code="PB")


@pytest.fixture
def district(db, province):
    return District.objects.create(province=province, name="Lahore")


@pytest.fixture
def court_level(db):
    return CourtLevel.objects.create(name="Civil Courts", code="civil", sort_order=1)


@pytest.fixture
def court(db, court_level, province, district):
    return Court.objects.create(
        name="Civil Courts Lahore",
        court_level=court_level,
        province=province,
        district=district,
        city="Lahore",
    )


@pytest.fixture
def category(db):
    return CaseCategory.objects.create(name="Civil", code="civil", is_criminal=False)


@pytest.fixture
def stage(db, category):
    return CaseStage.objects.create(category=category, name="Institution", code="civil_1", sort_order=1)


@pytest.fixture
def outcome_adjourned(db):
    return HearingOutcome.objects.create(name="Adjourned", code="adjourned")


@pytest.fixture
def firm_a(db):
    return Firm.objects.create(name="Alpha Law", slug="alpha-law")


@pytest.fixture
def firm_b(db):
    return Firm.objects.create(name="Beta Law", slug="beta-law")


@pytest.fixture
def admin_a(db, firm_a):
    return User.objects.create_user(
        username="admin_a",
        email="admin_a@example.com",
        password="Passw0rd!",
        role=UserRole.FIRM_ADMIN,
        firm=firm_a,
        first_name="Admin",
        last_name="A",
    )


@pytest.fixture
def junior_a(db, firm_a):
    return User.objects.create_user(
        username="junior_a",
        email="junior_a@example.com",
        password="Passw0rd!",
        role=UserRole.JUNIOR,
        firm=firm_a,
        first_name="Junior",
        last_name="A",
    )


@pytest.fixture
def admin_b(db, firm_b):
    return User.objects.create_user(
        username="admin_b",
        email="admin_b@example.com",
        password="Passw0rd!",
        role=UserRole.FIRM_ADMIN,
        firm=firm_b,
        first_name="Admin",
        last_name="B",
    )


def auth_client(user):
    client = APIClient()
    resp = client.post("/api/auth/login/", {"login": user.username, "password": "Passw0rd!"}, format="json")
    assert resp.status_code == 200, resp.content
    return client
