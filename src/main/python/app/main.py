import uvicorn
from api import apifactory as fp
from models import user, actions
from dto import employee
from dto import orders as order_dto
from dto import user_accounts as account_dto
import json
import copy
from pathlib import Path
import httpx
from pydantic import BaseModel
from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
import datetime
import uuid

app = fp.CoreAPI.getAPIObject()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def load_mock_data() -> dict:
    MOCK_DATA_PATH = Path(__file__).resolve().parents[4] / "data" / "mock_mappings.json"
    if not MOCK_DATA_PATH.exists():
        return {}
    with MOCK_DATA_PATH.open("r", encoding="utf-8") as file_obj:
        return json.load(file_obj)


def load_mock_users() -> dict:
    return load_mock_data().get("github_users", {})


def load_mock_orders() -> dict:
    return load_mock_data().get("user_orders", {})


def calculate_total_amount(order: dict) -> float:
    pricing = order.get("pricing", {})
    unit_price = float(pricing.get("unit_price", 0))
    quantity = float(pricing.get("quantity", 1))
    tax = float(pricing.get("tax", 0))
    return round((unit_price * quantity) + tax, 2)


def with_total_amount(order: dict) -> dict:
    order_data = dict(order)
    order_data["total_amount"] = calculate_total_amount(order_data)
    return order_data


def normalize_orders_for_user(userid: str, orders: list) -> list:
    normalized = []
    for order in orders:
        order_data = with_total_amount(order)
        order_data["user_id"] = userid
        normalized.append(order_data)
    return normalized


ORDERS_STORE = {
    userid: normalize_orders_for_user(userid, orders)
    for userid, orders in load_mock_orders().items()
}


def order_id_to_int(order_id: str) -> int:
    digits = "".join(ch for ch in str(order_id) if ch.isdigit())
    if digits:
        return int(digits)
    return abs(hash(order_id)) % 1_000_000_000


def customer_id_for_user(userid: str) -> int:
    user_info = load_mock_users().get(userid, {})
    return int(user_info.get("id", 0))


def persist_user_orders_to_db(userid: str) -> None:
    customer_id = customer_id_for_user(userid)
    for order in ORDERS_STORE.get(userid, []):
        pricing = order.get("pricing", {})
        product = order.get("product", {})
        total_amount = calculate_total_amount(order)
        external_order_id = str(order.get("order_id", ""))
        unit_price = float(pricing.get("unit_price", 0))
        quantity = float(pricing.get("quantity", 1))
        tax = float(pricing.get("tax", 0))
        status = str(order.get("status", "UNKNOWN"))

        order_dto.upsert_full_order(
            user_id=userid,
            external_order_id=external_order_id,
            order_date=datetime.date.today(),
            order_status=status,
            customer_id=customer_id,
            product_id=str(product.get("product_id", "")),
            product_name=str(product.get("name", "")),
            product_category=str(product.get("category", "")),
            unit_price=unit_price,
            quantity=quantity,
            tax=tax,
            total_amount=total_amount,
        )

        # Backward compatibility for the existing compact orders table.
        order_dto.upsert_data(
            order_id=order_id_to_int(external_order_id),
            order_date=datetime.date.today(),
            total_amount=total_amount,
            order_status=status,
            customer_id=customer_id,
        )


def seed_orders_store_to_db() -> None:
    for userid in ORDERS_STORE.keys():
        persist_user_orders_to_db(userid)


try:
    seed_orders_store_to_db()
except Exception:
    # Keep API available even when DB is temporarily unavailable.
    pass


def get_user_orders(userid: str) -> list:
    db_orders = order_dto.read_full_orders_by_user(userid)
    if db_orders:
        return db_orders
    return ORDERS_STORE.get(userid, [])


class OrderPricingUpdate(BaseModel):
    unit_price: Optional[float] = None
    quantity: Optional[float] = None
    tax: Optional[float] = None
    status: Optional[str] = None


class CheckoutItem(BaseModel):
    id: str
    name: str
    category: str
    price: float
    quantity: int


class CheckoutRequest(BaseModel):
    items: list[CheckoutItem]


class SignUpRequest(BaseModel):
    username: str
    email: str
    password: str


class LoginRequest(BaseModel):
    username: str
    password: str

@app.get("/")
def api_home():
    return {"message": "Home!"}


@app.post("/auth/signup")
def signup(payload: SignUpRequest):
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    try:
        account = account_dto.create_account(
            username=payload.username.strip(),
            email=payload.email.strip().lower(),
            password=payload.password,
        )
        return {"message": "Account created.", "account": account}
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/auth/login")
def login(payload: LoginRequest):
    account = account_dto.authenticate(payload.username.strip(), payload.password)
    if not account:
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    return {"message": "Login successful.", "account": account}

@app.get("/hello")
def say_hello():
    return {"message": "Hello, welcome to FastAPI!"}

@app.get("/github/{userid}")
async def git_user(userid: str):
    users = load_mock_users()
    if userid in users:
        user_data = dict(users[userid])
        user_data["orders"] = get_user_orders(userid)
        return user_data

    async with httpx.AsyncClient() as client:
        response = await client.get(f"https://api.github.com/users/{userid}")
        if response.status_code == 200:
            user_data = response.json()
            user_data["orders"] = get_user_orders(userid)
            return user_data
    return {"message": f"No mock mapping and GitHub lookup failed for {userid}"}


@app.get("/orders/{userid}")
def user_orders(userid: str):
    orders = [with_total_amount(order) for order in get_user_orders(userid)]
    return {
        "userid": userid,
        "orders": orders,
    }


@app.get("/orders-db/{userid}")
def user_orders_db(userid: str):
    orders = order_dto.read_full_orders_by_user(userid)
    return {
        "userid": userid,
        "orders": orders,
        "source": "database",
    }


@app.post("/orders/{userid}/checkout")
def checkout_orders(userid: str, payload: CheckoutRequest):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty.")

    if userid not in ORDERS_STORE:
        ORDERS_STORE[userid] = []

    created_orders = []
    for item in payload.items:
        quantity = max(1, int(item.quantity))
        unit_price = float(item.price)
        tax = round((unit_price * quantity) * 0.08, 2)
        order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        order = {
            "order_id": order_id,
            "status": "PROCESSING",
            "user_id": userid,
            "product": {
                "product_id": item.id,
                "name": item.name,
                "category": item.category,
            },
            "pricing": {
                "unit_price": unit_price,
                "quantity": quantity,
                "tax": tax,
            },
        }
        order = with_total_amount(order)
        ORDERS_STORE[userid].append(order)
        created_orders.append(order)

    persist_user_orders_to_db(userid)
    return {
        "message": "Checkout completed",
        "userid": userid,
        "created_orders": created_orders,
    }


@app.patch("/orders/{userid}/{order_id}")
def update_order_pricing(userid: str, order_id: str, update: OrderPricingUpdate):
    orders = ORDERS_STORE.get(userid)
    if not orders:
        raise HTTPException(status_code=404, detail=f"No orders found for user {userid}")

    target_order = None
    for order in orders:
        if str(order.get("order_id")) == order_id:
            target_order = order
            break

    if not target_order:
        raise HTTPException(status_code=404, detail=f"Order {order_id} not found for {userid}")

    pricing = target_order.setdefault("pricing", {})
    if update.unit_price is not None:
        pricing["unit_price"] = update.unit_price
    if update.quantity is not None:
        pricing["quantity"] = update.quantity
    if update.tax is not None:
        pricing["tax"] = update.tax
    if update.status is not None:
        target_order["status"] = update.status.upper()

    updated_order = with_total_amount(target_order)
    target_order["total_amount"] = updated_order["total_amount"]
    persist_user_orders_to_db(userid)
    return {
        "message": "Order updated",
        "order": updated_order,
    }


@app.post("/orders/reload")
def reload_orders_from_mock():
    global ORDERS_STORE
    ORDERS_STORE = {
        userid: normalize_orders_for_user(userid, copy.deepcopy(orders))
        for userid, orders in load_mock_orders().items()
    }
    seed_orders_store_to_db()
    return {"message": "Orders reloaded from mock mappings", "users": len(ORDERS_STORE)}

@app.post("/user/{id}")
async def user_info(user: user.User):
    return {"user_name": user.name, "user_email": user.email}

@app.post("/actions/{action_type}")
async def action_info(actions: actions.Actions, action_type: str):
    model_info = None
    data = None
    if action_type == 'user':
        model_info = await git_user("rohitemmadishetty")
        if "id" not in model_info or "name" not in model_info or "following" not in model_info:
            return {"error": "User payload missing required keys: id, name, following"}
    
    if actions.create == 'Y':
        employee.insert_data(model_info['id'], model_info['name'], model_info['following'])
    if actions.read == 'Y':
        data = employee.read_data(model_info['name'])
    if actions.update == 'Y':
        employee.update_data(model_info['name'], 999)
        data = employee.read_data(model_info['name'])
    if actions.delete == 'Y':
        employee.delete_data(model_info['name'])
    return {"create_action": actions.create, "read_action": actions.read, 
            "update_action": actions.update, "delete_action": actions.delete, "data": data}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)