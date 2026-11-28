# Appareils de Cuisine — интернет-магазин кухонной техники

Учебный проект по дисциплине **«Введение в интернет-технологии»** (БГТУ «ВОЕНМЕХ» им. Д.Ф. Устинова).

- **Вариант:** № 5 (Группа А «Каталог и подбор» — *Магазин кухонной техники*)
- **Разработчик:** Бурдин Д. В., группа Н253Б
- **Репозиторий:** https://github.com/Raiden2077/appareils-de-cuisine
- **Развернутое приложение (HTTPS):** _будет добавлено сразу после публикации на хостинге_
- **Тестовая учетная запись для проверки:** `demo@appareils.example` / `DemoUser2026!`

## Что реализовано

1. **ПР 1 (HTML, CSS):** семантическая разметка, 5+ связанных страниц (`index.html`, `catalog.html`, `product.html`, `cart.html`, `contacts.html`, `collection.html`, `about.html`, `user.html`, `404.html`), адаптивный макет на Flexbox/Grid (проверен на ширине от 360 px), собственный SVG-логотип.
2. **ПР 2 (JavaScript, fetch, внешний API):**
   - интерактивные формы (индивидуальный заказ, обратная связь, фильтры каталога) с клиентской валидацией и выводом ошибок рядом с полями;
   - динамическая фильтрация, поиск, сортировка, корзина на `localStorage`;
   - интеграция с внешним API курсов валют ЦБ РФ (`https://www.cbr-xml-daily.ru/daily_json.js`) с индикатором загрузки и обработкой сетевых ошибок.
3. **ПР 3 (Python, FastAPI, SQLite):**
   - REST API на FastAPI (`GET /api/health`, `GET /api/products`, `GET /api/products/{id}`, `POST /api/register`, `POST /api/login`, `POST /api/orders`, `GET /api/users/{user_id}/orders`);
   - хеширование паролей с солью (`pwdlib` / Argon2id) и параметризованные SQL-запросы;
   - автоматическая инициализация и наполнение каталога (15 позиций товаров).
4. **ПР 4 (Docker, переменные окружения, хостинг, HTTPS):**
   - зависимости зафиксированы в `requirements.txt`;
   - конфигурация вынесена в переменные окружения (`DB_PATH`, `HOST`, `PORT`, `CORS_ORIGINS`, `DEMO_USER_*`);
   - подготовлены `Dockerfile` и `.dockerignore` для воспроизводимой сборки и запуска.

## Структура базы данных

База данных SQLite состоит из 3 связанных между собой таблиц:

1. **`users`** — учетные записи пользователей:
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`) — уникальный идентификатор пользователя;
   - `email` (`TEXT UNIQUE NOT NULL`) — адрес электронной почты;
   - `password_hash` (`TEXT NOT NULL`) — хеш пароля (Argon2id через `pwdlib`);
   - `name` (`TEXT`) — имя пользователя;
   - `phone` (`TEXT`) — контактный телефон.
2. **`products`** — каталог кухонной техники (15 позиций):
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`) — уникальный идентификатор товара;
   - `title` (`TEXT NOT NULL`) — наименование товара;
   - `price` (`INTEGER NOT NULL`) — стоимость в рублях;
   - `description` (`TEXT`) — подробное описание;
   - `image_url` (`TEXT`) — путь к изображению.
3. **`orders`** — заказы пользователей:
   - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`) — номер заказа;
   - `user_id` (`INTEGER NOT NULL REFERENCES users(id)`) — внешний ключ на покупателя;
   - `product_id` (`INTEGER NOT NULL REFERENCES products(id)`) — внешний ключ на товар;
   - `status` (`TEXT NOT NULL`) — статус заказа (`created`);
   - `created_at` (`TEXT DEFAULT CURRENT_TIMESTAMP`) — дата и время создания.

### Связи между таблицами
- `users (1) ──< (N) orders`
- `products (1) ──< (N) orders`

### Меры безопасности
1. Пароли в открытом виде не сохраняются — используется хеширование Argon2id с солью (`pwdlib`).
2. Все SQL-запросы выполняются с параметризацией (`?`), что исключает SQL-инъекции.
3. Прямой HTTP-доступ к каталогу `database/`, `.env` и служебным файлам заблокирован.

## Переменные окружения

Скопируйте `.env.example` в `.env` при локальном запуске (в Docker используются значения по умолчанию и переданные `-e` параметры):

| Переменная | Назначение | Значение по умолчанию |
|---|---|---|
| `DB_PATH` | Путь к файлу SQLite | `database/database.db` (в Docker: `/app/data/database.db`) |
| `HOST` | Хост прослушивания | `0.0.0.0` |
| `PORT` | Порт сервера | `8000` |
| `CORS_ORIGINS` | Разрешенные CORS-источники (через запятую) | `*` |
| `DEMO_USER_EMAIL` | Email тестовой учетной записи (опционально) | — |
| `DEMO_USER_PASSWORD` | Пароль тестовой учетной записи (опционально) | — |

## Запуск через Docker (рекомендуемый способ)

```bash
docker build -t appareils-de-cuisine .
docker run -d --name appareils-app -p 8000:8000 -v appareils_data:/app/data appareils-de-cuisine
```

После запуска приложение будет доступно по адресу `http://localhost:8000`, документация API — `http://localhost:8000/docs`.

## Локальный запуск без Docker

Требуется Python 3.12+.

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn database.main:app --host 0.0.0.0 --port 8000
```

Для принудительного пересоздания пустой базы с каталогом товаров можно выполнить:

```bash
python database/init_db.py
```
