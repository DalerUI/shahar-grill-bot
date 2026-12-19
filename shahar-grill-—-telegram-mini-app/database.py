"""
database.py — SQLite (aiosqlite) ma'lumotlar bazasi qatlami.
Foydalanuvchilar va buyurtmalarni asinxron saqlash, yangilash va olish.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import aiosqlite

DB_PATH = os.getenv("DB_PATH", "shop.db")

VALID_STATUSES = (
    "new",
    "accepted",
    "cooking",
    "delivering",
    "completed",
    "cancelled",
)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


async def init_db(db_path: str = DB_PATH) -> None:
    """Ma'lumotlar bazasini va kerakli jadvallarni yaratadi."""
    async with aiosqlite.connect(db_path) as db:
        await db.execute("PRAGMA journal_mode=WAL;")
        await db.execute("PRAGMA foreign_keys=ON;")

        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                user_id    INTEGER PRIMARY KEY,
                full_name  TEXT NOT NULL DEFAULT '',
                phone      TEXT NOT NULL DEFAULT '',
                address    TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )

        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS orders (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id       INTEGER NOT NULL,
                items_json    TEXT NOT NULL,
                total_price   INTEGER NOT NULL,
                delivery_type TEXT NOT NULL,
                phone         TEXT NOT NULL,
                address       TEXT NOT NULL DEFAULT '',
                comment       TEXT NOT NULL DEFAULT '',
                status        TEXT NOT NULL DEFAULT 'new',
                created_at    TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (user_id)
            )
            """
        )

        await db.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_orders_user_created
            ON orders (user_id, created_at DESC)
            """
        )

        await db.commit()


async def upsert_user(
    user_id: int,
    full_name: str,
    phone: Optional[str] = None,
    address: Optional[str] = None,
    db_path: str = DB_PATH,
) -> Dict[str, Any]:
    """Foydalanuvchi ma'lumotlarini saqlaydi yoki yangilaydi."""
    now = _utc_now_iso()
    clean_name = (full_name or "").strip()[:120]
    clean_phone = phone.strip()[:40] if phone is not None else None
    clean_address = address.strip()[:300] if address is not None else None

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            "SELECT user_id, full_name, phone, address, created_at FROM users WHERE user_id = ?",
            (user_id,),
        )
        existing = await cur.fetchone()

        if existing is None:
            await db.execute(
                """
                INSERT INTO users (user_id, full_name, phone, address, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    clean_name,
                    clean_phone or "",
                    clean_address or "",
                    now,
                ),
            )
        else:
            new_name = clean_name if clean_name else existing["full_name"]
            new_phone = clean_phone if clean_phone is not None else existing["phone"]
            new_address = clean_address if clean_address is not None else existing["address"]
            await db.execute(
                """
                UPDATE users
                SET full_name = ?, phone = ?, address = ?
                WHERE user_id = ?
                """,
                (new_name, new_phone, new_address, user_id),
            )

        await db.commit()
        cur = await db.execute(
            "SELECT user_id, full_name, phone, address, created_at FROM users WHERE user_id = ?",
            (user_id,),
        )
        row = await cur.fetchone()
        return dict(row) if row else {}


async def get_user(user_id: int, db_path: str = DB_PATH) -> Optional[Dict[str, Any]]:
    """ID bo'yicha foydalanuvchini qaytaradi."""
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            "SELECT user_id, full_name, phone, address, created_at FROM users WHERE user_id = ?",
            (user_id,),
        )
        row = await cur.fetchone()
        return dict(row) if row else None


async def create_order(
    user_id: int,
    full_name: str,
    items: List[Dict[str, Any]],
    total_price: int,
    delivery_type: str,
    phone: str,
    address: str = "",
    comment: str = "",
    db_path: str = DB_PATH,
) -> Dict[str, Any]:
    """Yangi buyurtma yaratadi va foydalanuvchining telefon/manzilini yangilaydi."""
    if delivery_type not in ("delivery", "pickup"):
        raise ValueError("delivery_type 'delivery' yoki 'pickup' bo'lishi kerak.")
    if total_price < 0:
        raise ValueError("total_price manfiy bo'lishi mumkin emas.")

    now = _utc_now_iso()
    items_json = json.dumps(items, ensure_ascii=False)
    clean_phone = phone.strip()[:40]
    clean_address = address.strip()[:300]
    clean_comment = comment.strip()[:500]
    clean_name = (full_name or "").strip()[:120]

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            "SELECT user_id, full_name, phone, address FROM users WHERE user_id = ?",
            (user_id,),
        )
        existing = await cur.fetchone()
        if existing is None:
            await db.execute(
                """
                INSERT INTO users (user_id, full_name, phone, address, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (user_id, clean_name, clean_phone, clean_address, now),
            )
        else:
            await db.execute(
                """
                UPDATE users
                SET full_name = ?, phone = ?, address = ?
                WHERE user_id = ?
                """,
                (
                    clean_name or existing["full_name"],
                    clean_phone or existing["phone"],
                    clean_address if delivery_type == "delivery" else existing["address"],
                    user_id,
                ),
            )

        cursor = await db.execute(
            """
            INSERT INTO orders (
                user_id, items_json, total_price, delivery_type,
                phone, address, comment, status, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)
            """,
            (
                user_id,
                items_json,
                int(total_price),
                delivery_type,
                clean_phone,
                clean_address,
                clean_comment,
                now,
            ),
        )
        order_id = cursor.lastrowid
        await db.commit()

        cur = await db.execute(
            """
            SELECT id, user_id, items_json, total_price, delivery_type,
                   phone, address, comment, status, created_at
            FROM orders
            WHERE id = ?
            """,
            (order_id,),
        )
        row = await cur.fetchone()
        return _format_order_row(row)


async def get_order_by_id(order_id: int, db_path: str = DB_PATH) -> Optional[Dict[str, Any]]:
    """Buyurtmani ID bo'yicha oladi."""
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            """
            SELECT o.id, o.user_id, o.items_json, o.total_price, o.delivery_type,
                   o.phone, o.address, o.comment, o.status, o.created_at,
                   COALESCE(u.full_name, '') AS full_name
            FROM orders o
            LEFT JOIN users u ON u.user_id = o.user_id
            WHERE o.id = ?
            """,
            (order_id,),
        )
        row = await cur.fetchone()
        return _format_order_row(row) if row else None


async def update_order_status(
    order_id: int,
    new_status: str,
    db_path: str = DB_PATH,
) -> Optional[Dict[str, Any]]:
    """Buyurtma holatini yangilaydi va yangilangan buyurtmani qaytaradi."""
    if new_status not in VALID_STATUSES:
        raise ValueError(f"Noto'g'ri status: {new_status}")

    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "UPDATE orders SET status = ? WHERE id = ?",
            (new_status, order_id),
        )
        if cursor.rowcount == 0:
            return None
        await db.commit()

    return await get_order_by_id(order_id, db_path=db_path)


async def get_user_orders(
    user_id: int,
    limit: int = 10,
    db_path: str = DB_PATH,
) -> List[Dict[str, Any]]:
    """Foydalanuvchining oxirgi buyurtmalarini qaytaradi (eng yangilari birinchi)."""
    safe_limit = max(1, min(int(limit), 50))
    async with aiosqlite.connect(db_path) as db:
        db.row_factory = aiosqlite.Row
        cur = await db.execute(
            """
            SELECT id, user_id, items_json, total_price, delivery_type,
                   phone, address, comment, status, created_at
            FROM orders
            WHERE user_id = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (user_id, safe_limit),
        )
        rows = await cur.fetchall()
        return [_format_order_row(r) for r in rows]


def _format_order_row(row: aiosqlite.Row) -> Dict[str, Any]:
    data = dict(row)
    try:
        data["items"] = json.loads(data.get("items_json") or "[]")
    except (json.JSONDecodeError, TypeError):
        data["items"] = []
    return data
