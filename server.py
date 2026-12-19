"""
server.py — FastAPI + aiogram 3.x bitta event-loop da (asyncio.gather).
Telegram Mini App uchun xavfsiz API, HMAC-SHA256 initData tekshiruvi,
avtomatik Menu Button va admin inline status boshqaruvi.
"""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import html
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional
from urllib.parse import parse_qsl

from aiogram import Bot, Dispatcher, F, Router
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import CommandStart
from aiogram.types import (
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

from database import (
    VALID_STATUSES,
    create_order,
    get_order_by_id,
    get_user_orders,
    init_db,
    update_order_status,
    upsert_user,
)

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("shahar_grill")

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
ADMIN_ID_RAW = os.getenv("ADMIN_ID", "0").strip()
WEBAPP_URL = os.getenv("WEBAPP_URL", "").strip().rstrip("/")
PORT = int(os.getenv("PORT", "8000"))

if not BOT_TOKEN:
    raise RuntimeError("BOT_TOKEN .env faylida ko'rsatilmagan!")
try:
    ADMIN_ID = int(ADMIN_ID_RAW)
except ValueError as exc:
    raise RuntimeError("ADMIN_ID butun son bo'lishi kerak!") from exc

if not WEBAPP_URL:
    logger.warning(
        "WEBAPP_URL ko'rsatilmagan! Cloudflare tunnel olgach .env faylga kiriting."
    )

BASE_DIR = Path(__file__).resolve().parent
WEBAPP_HTML_PATH = BASE_DIR / "webapp" / "index.html"

DELIVERY_FEE = 15_000
FREE_DELIVERY_THRESHOLD = 120_000
INIT_DATA_MAX_AGE_SECONDS = 24 * 60 * 60  # 24 soat

# Server tomondagi rasmiy narxlar katalogi (narx soxtalashtirishga qarshi)
PRODUCT_CATALOG: Dict[int, Dict[str, Any]] = {
    1: {"name": "Double Smash Burger", "price": 48_000, "category": "Burgerlar"},
    2: {"name": "Crispy BBQ Chicken", "price": 42_000, "category": "Burgerlar"},
    3: {"name": "Pepperoni Wood-Fired", "price": 79_000, "category": "Pitsa"},
    4: {"name": "Quattro Formaggi", "price": 84_000, "category": "Pitsa"},
    5: {"name": "Rezavorli Limonad", "price": 24_000, "category": "Ichimliklar"},
    6: {"name": "Muzdek Yalpizli Mojito", "price": 22_000, "category": "Ichimliklar"},
    7: {"name": "Shahar Grill Combo", "price": 69_000, "category": "Combo"},
    8: {"name": "Do'stlar Seti (2 kishi)", "price": 135_000, "category": "Combo"},
}

STATUS_LABELS: Dict[str, str] = {
    "new": "🆕 Yangi buyurtma",
    "accepted": "✅ Qabul qilindi",
    "cooking": "👨‍🍳 Tayyorlanmoqda",
    "delivering": "🛵 Kuryerda",
    "completed": "🎉 Yetkazildi",
    "cancelled": "❌ Bekor qilindi",
}

CUSTOMER_STATUS_TEXT: Dict[str, str] = {
    "accepted": "Buyurtmangiz qabul qilindi! Tez orada tayyorlashni boshlaymiz.",
    "cooking": "Oshpazlarimiz buyurtmangizni hozir tayyorlamoqda.",
    "delivering": "Kuryerimiz buyurtmangizni olib yo'lga chiqdi. Yaqin orada yetib boradi!",
    "completed": "Buyurtmangiz muvaffaqiyatli yetkazildi. Yoqimli ishtaha!",
    "cancelled": "Afsuski, buyurtmangiz bekor qilindi. Savollar bo'lsa botga yozing.",
}


def format_sum(amount: int) -> str:
    return f"{int(amount):,}".replace(",", " ") + " so‘m"


def verify_telegram_init_data(init_data: str, bot_token: str) -> Dict[str, Any]:
    """
    Telegram WebApp initData satrini HMAC-SHA256 orqali xavfsiz tekshiradi.
    Haqiqiy bo'lsa ichidagi user va boshqa maydonlarni qaytaradi.
    """
    if not init_data or not isinstance(init_data, str):
        raise HTTPException(status_code=401, detail="Telegram initData yuborilmadi.")

    try:
        parsed_pairs = dict(parse_qsl(init_data, strict_parsing=True, keep_blank_values=True))
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="initData formati noto'g'ri.") from exc

    received_hash = parsed_pairs.pop("hash", None)
    if not received_hash:
        raise HTTPException(status_code=401, detail="initData ichida hash mavjud emas.")

    # auth_date muddatini tekshirish
    auth_date_raw = parsed_pairs.get("auth_date")
    if auth_date_raw:
        try:
            auth_ts = int(auth_date_raw)
        except ValueError as exc:
            raise HTTPException(status_code=401, detail="auth_date noto'g'ri.") from exc
        if abs(time.time() - auth_ts) > INIT_DATA_MAX_AGE_SECONDS:
            raise HTTPException(status_code=401, detail="initData muddati tugagan. Ilovani qayta oching.")

    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(parsed_pairs.items()))
    secret_key = hmac.new(b"WebAppData", bot_token.encode("utf-8"), hashlib.sha256).digest()
    calculated_hash = hmac.new(
        secret_key, data_check_string.encode("utf-8"), hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        raise HTTPException(status_code=401, detail="Telegram imzosi (HMAC) yaroqsiz.")

    user_raw = parsed_pairs.get("user")
    if not user_raw:
        raise HTTPException(status_code=401, detail="initData ichida user ma'lumoti topilmadi.")

    try:
        user_data = json.loads(user_raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=401, detail="user JSON formati noto'g'ri.") from exc

    if not isinstance(user_data, dict) or not isinstance(user_data.get("id"), int):
        raise HTTPException(status_code=401, detail="user_id yaroqsiz.")

    parsed_pairs["user_obj"] = user_data
    return parsed_pairs


def build_admin_keyboard(order_id: int, current_status: str) -> InlineKeyboardMarkup:
    """Admin xabari uchun buyurtma statusini o'zgartiruvchi inline tugmalar."""
    buttons = [
        [
            InlineKeyboardButton(
                text="✅ Qabul qilish",
                callback_data=f"ord:{order_id}:accepted",
            ),
            InlineKeyboardButton(
                text="👨‍🍳 Tayyorlanmoqda",
                callback_data=f"ord:{order_id}:cooking",
            ),
        ],
        [
            InlineKeyboardButton(
                text="🛵 Kuryerda",
                callback_data=f"ord:{order_id}:delivering",
            ),
            InlineKeyboardButton(
                text="🎉 Yetkazildi",
                callback_data=f"ord:{order_id}:completed",
            ),
        ],
        [
            InlineKeyboardButton(
                text="❌ Bekor qilish",
                callback_data=f"ord:{order_id}:cancelled",
            ),
        ],
    ]
    if current_status in ("completed", "cancelled"):
        return InlineKeyboardMarkup(inline_keyboard=[])
    return InlineKeyboardMarkup(inline_keyboard=buttons)


def format_order_message(order: Dict[str, Any], customer_name: str, is_admin: bool = False) -> str:
    """HTML formatida xavfsiz (escaped) buyurtma xabarini shakllantiradi."""
    status_label = STATUS_LABELS.get(order["status"], order["status"])
    delivery_label = "🛵 Kuryer orqali" if order["delivery_type"] == "delivery" else "🛍 Olib ketish"

    lines: List[str] = []
    if is_admin:
        lines.append(f"<b>📥 Yangi buyurtma #{order['id']}</b>")
    else:
        lines.append(f"<b>🧾 Buyurtma #{order['id']} qabul qilindi!</b>")

    lines.append(f"Holat: <b>{html.escape(status_label)}</b>")
    lines.append(f"Mijoz: {html.escape(customer_name or 'Noma’lum')} (ID: <code>{order['user_id']}</code>)")
    lines.append(f"Telefon: <code>{html.escape(order['phone'])}</code>")
    lines.append(f"Usul: {delivery_label}")
    if order["delivery_type"] == "delivery" and order.get("address"):
        lines.append(f"Manzil: {html.escape(order['address'])}")
    if order.get("comment"):
        lines.append(f"Izoh: {html.escape(order['comment'])}")

    lines.append("\n<b>Mahsulotlar:</b>")
    subtotal = 0
    for item in order.get("items", []):
        item_name = html.escape(str(item.get("name", "Mahsulot")))
        qty = int(item.get("qty", 1))
        price = int(item.get("price", 0))
        row_total = qty * price
        subtotal += row_total
        lines.append(f"• {item_name} × {qty} — {format_sum(row_total)}")

    delivery_fee = max(0, int(order["total_price"]) - subtotal)
    if order["delivery_type"] == "delivery":
        if delivery_fee > 0:
            lines.append(f"\nYetkazib berish: {format_sum(delivery_fee)}")
        else:
            lines.append("\nYetkazib berish: <b>Bepul</b>")

    lines.append(f"<b>Jami summa: {format_sum(order['total_price'])}</b>")
    return "\n".join(lines)


# --- Pydantic modellar ---
class CartItemPayload(BaseModel):
    id: int = Field(..., ge=1)
    qty: int = Field(..., ge=1, le=99)


class CreateOrderRequest(BaseModel):
    initData: str = Field(..., min_length=10)
    items: List[CartItemPayload] = Field(..., min_length=1, max_length=50)
    delivery_type: Literal["delivery", "pickup"]
    phone: str = Field(..., min_length=7, max_length=40)
    address: str = Field(default="", max_length=300)
    comment: str = Field(default="", max_length=500)


# --- Aiogram bot va dispatcher ---
bot = Bot(
    token=BOT_TOKEN,
    default=DefaultBotProperties(parse_mode=ParseMode.HTML),
)
dp = Dispatcher()
router = Router()
dp.include_router(router)


@router.message(CommandStart())
async def cmd_start(message: Message) -> None:
    user = message.from_user
    if user:
        full_name = " ".join(part for part in (user.first_name, user.last_name) if part).strip()
        await upsert_user(user_id=user.id, full_name=full_name)

    greeting = (
        f"Assalomu alaykum, <b>{html.escape(user.first_name if user else 'Mehmon')}</b>! 👋\n\n"
        "<b>Shahar Grill</b> — yangi smash burgerlar, issiq wood-fired pitsalar va "
        "muzdek ichimliklarni to'g'ridan-to'g'ri Telegram ichidan buyurtma qiling.\n\n"
        "Pastdagi tugmani bosing yoki chap pastdagi <b>🛍 Do‘kon</b> menyusidan oching:"
    )

    if WEBAPP_URL:
        kb = InlineKeyboardMarkup(
            inline_keyboard=[
                [
                    InlineKeyboardButton(
                        text="🛍 Do‘konni ochish",
                        web_app=WebAppInfo(url=WEBAPP_URL),
                    )
                ]
            ]
        )
        await message.answer(greeting, reply_markup=kb)
    else:
        await message.answer(
            greeting + "\n\n<i>Eslatma: WEBAPP_URL hali .env faylida o‘rnatilmagan.</i>"
        )


@router.callback_query(F.data.startswith("ord:"))
async def handle_admin_order_status(callback: CallbackQuery) -> None:
    if not callback.from_user or callback.from_user.id != ADMIN_ID:
        await callback.answer("Bu amal faqat admin uchun!", show_alert=True)
        return

    parts = (callback.data or "").split(":")
    if len(parts) != 3:
        await callback.answer("Noto'g'ri so'rov.", show_alert=True)
        return

    try:
        order_id = int(parts[1])
    except ValueError:
        await callback.answer("Buyurtma ID noto'g'ri.", show_alert=True)
        return

    new_status = parts[2]
    if new_status not in VALID_STATUSES:
        await callback.answer("Noma'lum status.", show_alert=True)
        return

    updated_order = await update_order_status(order_id=order_id, new_status=new_status)
    if not updated_order:
        await callback.answer("Buyurtma bazada topilmadi.", show_alert=True)
        return

    customer_name = updated_order.get("full_name") or "Mijoz"
    new_text = format_order_message(updated_order, customer_name=customer_name, is_admin=True)
    new_markup = build_admin_keyboard(order_id, new_status)

    if callback.message:
        try:
            await callback.message.edit_text(
                new_text,
                reply_markup=new_markup if new_markup.inline_keyboard else None,
            )
        except Exception as exc:
            logger.warning("Admin xabarini yangilashda xatolik: %s", exc)

    # Mijozga jonli bildirishnoma yuborish
    status_title = STATUS_LABELS.get(new_status, new_status)
    status_note = CUSTOMER_STATUS_TEXT.get(new_status, "Buyurtma holati yangilandi.")
    try:
        await bot.send_message(
            chat_id=updated_order["user_id"],
            text=(
                f"<b>Buyurtma #{order_id} yangilandi</b>\n"
                f"Holat: <b>{html.escape(status_title)}</b>\n\n"
                f"{html.escape(status_note)}"
            ),
        )
    except Exception as exc:
        logger.warning("Mijozga bildirishnoma yuborilmadi (user_id=%s): %s", updated_order["user_id"], exc)

    await callback.answer(f"Status o'zgardi: {status_title}")


async def configure_menu_button() -> None:
    """Bot ishga tushganda chap pastdagi Menu Button ni avtomatik sozlaydi."""
    if not WEBAPP_URL:
        return
    try:
        await bot.set_chat_menu_button(
            menu_button=MenuButtonWebApp(
                text="🛍 Do‘kon",
                web_app=WebAppInfo(url=WEBAPP_URL),
            )
        )
        logger.info("Menu Button muvaffaqiyatli o'rnatildi: %s", WEBAPP_URL)
    except Exception as exc:
        logger.error("Menu Button o'rnatishda xatolik: %s", exc)


# --- FastAPI ilovasi ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    await configure_menu_button()
    yield


app = FastAPI(title="Shahar Grill Mini App API", lifespan=lifespan)


@app.get("/")
async def serve_webapp() -> FileResponse:
    if not WEBAPP_HTML_PATH.exists():
        raise HTTPException(status_code=404, detail="webapp/index.html topilmadi.")
    return FileResponse(WEBAPP_HTML_PATH, media_type="text/html; charset=utf-8")


@app.get("/api/menu")
async def get_menu() -> JSONResponse:
    products = [{"id": pid, **info} for pid, info in PRODUCT_CATALOG.items()]
    return JSONResponse(
        {
            "ok": True,
            "delivery_fee": DELIVERY_FEE,
            "free_delivery_threshold": FREE_DELIVERY_THRESHOLD,
            "products": products,
        }
    )


@app.post("/api/order")
async def create_order_endpoint(payload: CreateOrderRequest) -> JSONResponse:
    verified = verify_telegram_init_data(payload.initData, BOT_TOKEN)
    tg_user = verified["user_obj"]
    user_id = int(tg_user["id"])
    full_name = " ".join(
        part for part in (tg_user.get("first_name"), tg_user.get("last_name")) if part
    ).strip()

    clean_phone = payload.phone.strip()
    digits_only = "".join(ch for ch in clean_phone if ch.isdigit())
    if len(digits_only) < 9:
        raise HTTPException(status_code=400, detail="Telefon raqamingizni to'liq kiriting.")

    clean_address = payload.address.strip()
    if payload.delivery_type == "delivery" and len(clean_address) < 5:
        raise HTTPException(status_code=400, detail="Yetkazib berish manzilini kiriting.")

    # Narx va jami summani serverda xavfsiz hisoblash
    verified_items: List[Dict[str, Any]] = []
    subtotal = 0
    for item in payload.items:
        product = PRODUCT_CATALOG.get(item.id)
        if not product:
            raise HTTPException(status_code=400, detail=f"Mahsulot topilmadi (ID: {item.id}).")
        price = int(product["price"])
        subtotal += price * item.qty
        verified_items.append(
            {
                "id": item.id,
                "name": product["name"],
                "price": price,
                "qty": item.qty,
            }
        )

    delivery_fee = (
        0
        if payload.delivery_type == "pickup" or subtotal >= FREE_DELIVERY_THRESHOLD
        else DELIVERY_FEE
    )
    total_price = subtotal + delivery_fee

    order = await create_order(
        user_id=user_id,
        full_name=full_name,
        items=verified_items,
        total_price=total_price,
        delivery_type=payload.delivery_type,
        phone=clean_phone,
        address=clean_address if payload.delivery_type == "delivery" else "Olib ketish (filialdan)",
        comment=payload.comment.strip(),
    )

    # Mijozga chek yuborish
    try:
        customer_msg = format_order_message(order, customer_name=full_name, is_admin=False)
        await bot.send_message(chat_id=user_id, text=customer_msg)
    except Exception as exc:
        logger.warning("Mijozga chek yuborilmadi (user_id=%s): %s", user_id, exc)

    # Adminga buyurtma va boshqaruv tugmalarini yuborish
    try:
        admin_msg = format_order_message(order, customer_name=full_name, is_admin=True)
        await bot.send_message(
            chat_id=ADMIN_ID,
            text=admin_msg,
            reply_markup=build_admin_keyboard(order["id"], order["status"]),
        )
    except Exception as exc:
        logger.error("Adminga xabar yuborishda xatolik (ADMIN_ID=%s): %s", ADMIN_ID, exc)

    return JSONResponse(
        {
            "ok": True,
            "order": order,
        }
    )


@app.get("/api/orders/{user_id}")
async def get_orders_endpoint(
    user_id: int,
    limit: int = Query(default=10, ge=1, le=20),
    x_telegram_init_data: Optional[str] = Header(default=None, alias="X-Telegram-Init-Data"),
) -> JSONResponse:
    if not x_telegram_init_data:
        raise HTTPException(status_code=401, detail="Avtorizatsiya sarlavhasi (X-Telegram-Init-Data) talab qilinadi.")

    verified = verify_telegram_init_data(x_telegram_init_data, BOT_TOKEN)
    auth_user_id = int(verified["user_obj"]["id"])

    if auth_user_id != user_id and auth_user_id != ADMIN_ID:
        raise HTTPException(status_code=403, detail="Boshqa foydalanuvchi buyurtmalarini ko'rish taqiqlangan.")

    orders = await get_user_orders(user_id=user_id, limit=limit)
    return JSONResponse({"ok": True, "orders": orders})


async def main() -> None:
    import uvicorn

    config = uvicorn.Config(
        app=app,
        host="0.0.0.0",
        port=PORT,
        log_level="info",
    )
    server = uvicorn.Server(config)

    logger.info("FastAPI va aiogram 3.x bitta event-loop da ishga tushmoqda (port=%s)...", PORT)
    await asyncio.gather(
        server.serve(),
        dp.start_polling(bot, allowed_updates=dp.resolve_used_update_types()),
    )


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("Server to'xtatildi.")
