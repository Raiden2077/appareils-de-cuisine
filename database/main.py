from contextlib import asynccontextmanager
import os
from pathlib import Path
import sqlite3 as sql

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pwdlib import PasswordHash
from pydantic import BaseModel

try:
    from .init_db import get_db_path, init_database
except ImportError:
    from init_db import get_db_path, init_database

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DB_PATH = get_db_path()
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
] or ["*"]

password_hash_helper = PasswordHash.recommended()

BLOCKED_PREFIXES = (
    "/database",
    "/.env",
    "/.git",
    "/.venv",
    "/__pycache__",
)
BLOCKED_EXACT = {
    "/Dockerfile",
    "/.dockerignore",
    "/.gitignore",
    "/.env.example",
    "/requirements.txt",
    "/README.md",
}


def get_connection() -> sql.Connection:
    """Open a SQLite connection with Row factory enabled."""
    connection = sql.connect(DB_PATH)
    connection.row_factory = sql.Row
    return connection


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure SQLite tables and initial catalog exist on application startup."""
    init_database(DB_PATH, reset=False)
    yield


app = FastAPI(
    title="Appareils de Cuisine API",
    description="API интернет-магазина кухонной техники Appareils de Cuisine",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials="*" not in CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def block_internal_files(request: Request, call_next):
    """Prevent exposing backend source files, environment files, or raw SQLite DB."""
    path = request.url.path
    if path in BLOCKED_EXACT or any(path.startswith(prefix) for prefix in BLOCKED_PREFIXES):
        not_found_page = BASE_DIR / "404.html"
        if not_found_page.exists():
            return FileResponse(not_found_page, status_code=404)
        return JSONResponse(status_code=404, content={"detail": "Not Found"})
    return await call_next(request)


@app.exception_handler(404)
async def custom_404_handler(request: Request, exc: HTTPException):
    """Return HTML 404 page for web routes and JSON 404 for API endpoints."""
    if request.url.path.startswith("/api/"):
        return JSONResponse(status_code=404, content={"detail": exc.detail})
    not_found_page = BASE_DIR / "404.html"
    if not_found_page.exists():
        return FileResponse(not_found_page, status_code=404)
    return JSONResponse(status_code=404, content={"detail": "Not Found"})


class UserRegister(BaseModel):
    email: str
    password: str
    name: str = ""
    phone: str = ""


class UserLogin(BaseModel):
    email: str
    password: str


class OrderCreate(BaseModel):
    user_id: int
    product_id: int


@app.get("/api/health")
def health_check():
    """Verify server and database availability."""
    return {"status": "ok", "message": "the server works!"}


@app.get("/api/products")
def get_products():
    """Return the full catalog of products."""
    connection = get_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT id, title, price, description, image_url FROM products;"
        )
        return [dict(row) for row in cursor.fetchall()]
    finally:
        connection.close()


@app.get("/api/products/{product_id}")
def get_product(product_id: int):
    """Return detailed product information by ID."""
    connection = get_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT id, title, price, description, image_url FROM products WHERE id = ?;",
            (product_id,),
        )
        product = cursor.fetchone()
    finally:
        connection.close()

    if product is None:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return dict(product)


@app.post("/api/register")
def register(user_data: UserRegister):
    """Register a new user with an Argon2-hashed password."""
    email_clean = user_data.email.strip().lower()
    if not email_clean or not user_data.password:
        raise HTTPException(status_code=400, detail="Email и пароль обязательны")

    connection = get_connection()
    try:
        cursor = connection.cursor()
        hashed_password = password_hash_helper.hash(user_data.password)
        cursor.execute(
            """
            INSERT INTO users (email, password_hash, name, phone)
            VALUES (?, ?, ?, ?);
            """,
            (
                email_clean,
                hashed_password,
                user_data.name.strip(),
                user_data.phone.strip(),
            ),
        )
        connection.commit()
    except sql.IntegrityError:
        raise HTTPException(
            status_code=400,
            detail="Пользователь с таким email уже зарегистрирован!",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ошибка сервера: {exc}")
    finally:
        connection.close()

    return {"status": "ok", "message": "Пользователь успешно зарегистрирован!"}


@app.post("/api/login")
def login(credentials: UserLogin):
    """Authenticate user by email and password."""
    email_clean = credentials.email.strip().lower()
    connection = get_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT id, email, password_hash, name FROM users WHERE LOWER(email) = ?;",
            (email_clean,),
        )
        user = cursor.fetchone()
    finally:
        connection.close()

    if user is None or not password_hash_helper.verify(
        credentials.password, user["password_hash"]
    ):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")

    return {"id": user["id"], "name": user["name"], "email": user["email"]}


@app.post("/api/orders")
def create_order(order_data: OrderCreate):
    """Create a new order for an existing user and product."""
    connection = get_connection()
    try:
        cursor = connection.cursor()
        cursor.execute("SELECT id FROM users WHERE id = ?;", (order_data.user_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Пользователь не найден")

        cursor.execute(
            "SELECT id FROM products WHERE id = ?;", (order_data.product_id,)
        )
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Товар не найден")

        cursor.execute(
            "INSERT INTO orders (user_id, product_id, status) VALUES (?, ?, ?);",
            (order_data.user_id, order_data.product_id, "created"),
        )
        connection.commit()
    finally:
        connection.close()

    return {"status": "ok", "message": "Заказ успешно создан"}


@app.get("/api/users/{user_id}/orders")
def get_user_orders(user_id: int):
    """Return order history for the specified user."""
    connection = get_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            SELECT
                orders.id,
                orders.status,
                orders.created_at,
                products.title,
                products.price,
                products.image_url
            FROM orders
            JOIN products ON orders.product_id = products.id
            WHERE orders.user_id = ?
            ORDER BY orders.id DESC;
            """,
            (user_id,),
        )
        return [dict(row) for row in cursor.fetchall()]
    finally:
        connection.close()


app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="static")
