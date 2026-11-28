import os
import sqlite3 as sql
from pathlib import Path
from dotenv import load_dotenv
from pwdlib import PasswordHash

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "database.db"

PRODUCTS_DATA = [
    ("Духовая печь HYUNDAI", 29990, "Духовая печь HYUNDAI Бежевая", "assets/oven_hyundai.jpg"),
    ("Миксер SMEG", 54990, "Миксер SMEG Красный", "assets/mixer_smeg.jpg"),
    ("Блендер SMEG", 28990, "Блендер SMEG Красный", "assets/blender_smeg.jpg"),
    ("Чайник SMEG", 19990, "Чайник SMEG Красный", "assets/teapot_smeg.jpg"),
    ("Кофемашина SMEG", 49990, "Кофемашина SMEG Голубая", "assets/coffee_smeg.jpg"),
    ("Комбайн SMEG", 46990, "Комбайн SMEG Серый", "assets/combine_smeg.jpg"),
    ("Аэрогриль Phillips", 18490, "Аэрогриль Phillips Черный", "assets/aerogrill_phillips.jpg"),
    ("Холодильник Tesler", 16990, "Холодильник Tesler Мятный", "assets/fridge_tesler.jpg"),
    ("Микроволновая печь BOSCH", 34990, "Микроволновая печь BOSCH Черная", "assets/microwave_bosch.jpg"),
    ("Индукционная панель beko", 39990, "Индукционная панель beko Черная", "assets/cooker_beko.jpg"),
    ("Тостер Tesler", 4490, "Тостер Tesler серый", "assets/toster_tesler.jpg"),
    ("Вытяжка Maunfield", 23990, "Вытяжка Maunfield серая", "assets/range_hood_maunfield.jpg"),
    ("Посудомоечная машина Bosch", 42990, "Встраиваемая посудомоечная машина 45 см", "assets/dishwasher_bosch.jpg"),
    ("Гриль Tefal Optigrill", 15990, "Контактный электрогриль с автоматическими программами", "assets/grill_tefal.jpg"),
    ("Соковыжималка Braun", 8990, "Шнековая соковыжималка для овощей и фруктов", "assets/juicer_braun.jpg"),
]


def get_db_path() -> Path:
    """Resolve the SQLite database path from DB_PATH env var or default location."""
    raw_path = os.getenv("DB_PATH", "").strip()
    if not raw_path:
        return DEFAULT_DB_PATH
    path = Path(raw_path)
    if not path.is_absolute():
        path = BASE_DIR / path
    return path


def init_database(db_path: Path | None = None, reset: bool = False) -> Path:
    """Create database tables and seed initial products (and optional demo user)."""
    target_path = db_path or get_db_path()
    target_path.parent.mkdir(parents=True, exist_ok=True)

    connection = sql.connect(target_path)
    try:
        cursor = connection.cursor()
        if reset:
            cursor.executescript("""
                DROP TABLE IF EXISTS orders;
                DROP TABLE IF EXISTS products;
                DROP TABLE IF EXISTS users;
            """)

        cursor.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                name TEXT,
                phone TEXT
            );

            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                price INTEGER NOT NULL,
                description TEXT,
                image_url TEXT
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id),
                product_id INTEGER NOT NULL REFERENCES products(id),
                status TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        """)

        cursor.execute("SELECT COUNT(*) FROM products;")
        if cursor.fetchone()[0] == 0:
            cursor.executemany(
                """
                INSERT INTO products (title, price, description, image_url)
                VALUES (?, ?, ?, ?);
                """,
                PRODUCTS_DATA,
            )

        demo_email = os.getenv("DEMO_USER_EMAIL", "").strip().lower()
        demo_password = os.getenv("DEMO_USER_PASSWORD", "")
        if demo_email and demo_password:
            cursor.execute("SELECT id FROM users WHERE LOWER(email) = ?;", (demo_email,))
            if cursor.fetchone() is None:
                password_hash = PasswordHash.recommended().hash(demo_password)
                cursor.execute(
                    """
                    INSERT INTO users (email, password_hash, name, phone)
                    VALUES (?, ?, ?, ?);
                    """,
                    (
                        demo_email,
                        password_hash,
                        os.getenv("DEMO_USER_NAME", "Тестовый пользователь").strip(),
                        os.getenv("DEMO_USER_PHONE", "+7 (900) 000-00-00").strip(),
                    ),
                )

        connection.commit()
    finally:
        connection.close()

    return target_path


if __name__ == "__main__":
    created_path = init_database(reset=True)
    print(f"Database initialized at: {created_path}")
