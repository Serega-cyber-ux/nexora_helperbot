import json
import os
import random

import telebot
from telebot import types

import config

BOT_TOKEN = config.BOT_TOKEN

bot = telebot.TeleBot(BOT_TOKEN)

USERS_DATA_FILE = "users_data.json"
riddle_attempts = {}


def load_users_data(filename=USERS_DATA_FILE):
    try:
        with open(filename, "r", encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return {}


def save_users_data(users_data):
    with open(USERS_DATA_FILE, "w", encoding="utf-8") as file:
        json.dump(users_data, file, ensure_ascii=False, indent=2)


users_data = load_users_data()

if not os.path.exists(USERS_DATA_FILE):
    save_users_data(users_data)


def get_or_create_user(users_data, message):
    user_id = str(message.from_user.id)

    if user_id not in users_data:
        users_data[user_id] = {
            "first_name": message.from_user.first_name or "мандрівнику",
            "state": "idle",
            "completed_quests": 0,
            "current_quest": None,
            "inventory": [],
            "solved_riddles": 0,
            "current_riddle": None,
        }
    else:
        record = users_data[user_id]
        record.setdefault("solved_riddles", 0)
        record.setdefault("current_riddle", None)
        record.setdefault("inventory", [])
        record.setdefault("current_quest", None)

    return users_data[user_id]


# Адреса мініпрограми (Telegram Web App). Має бути HTTPS-посиланням на
# опубліковану папку MiniApp. Береться з config.py (WEBAPP_URL) або зі
# змінної середовища WEBAPP_URL.
WEBAPP_URL = (getattr(config, "WEBAPP_URL", "") or os.getenv("WEBAPP_URL", "")).strip()

# Напис на кнопці, яка відкриває мініпрограму
WEBAPP_BUTTON_TEXT = "🚀 Відкрити LEVEL UP"

# Відповіді на різні емоції
MOOD_REPLIES = {
    "втомився": "Присядь біля багаття. Навіть найдовша стежка пробачає паузу — відпочинь, я посторожую.",
    "😴": "Присядь біля багаття. Навіть найдовша стежка пробачає паузу — відпочинь, я посторожую.",
    "радію": "Нехай ця радість світить яскравіше за ліхтар. Запам'ятай цю мить, вона поведе тебе далі.",
    "😊": "Нехай ця радість світить яскравіше за ліхтар. Запам'ятай цю мить, вона поведе тебе далі.",
    "боюся": "Страх — лише тінь попереду вогню. Я поруч. Дихай повільно, і темрява відступить на крок.",
    "😟": "Страх — лише тінь попереду вогню. Я поруч. Дихай повільно, і темрява відступить на крок.",
}

# Секретне слово
SECRET_WORD = "світлячок"

EASTER_EGG_REPLY = (
    "Ти вимовив забуте слово. За мапою спалахує схований шлях: "
    "провідник Нексори чекав саме тебе."
)

# Звичайні відповіді провідника
GUIDE_REPLIES = [
    "{name}, стежка кличе далі. Тримай ліхтар вище!",
    "{name}, вітер з гір шепоче старі імена.",
    "{name}, довірся інстинкту: правильна дорога завжди трохи страшніша.",
    "{name}, я чую тебе. Багаття ще тепле, а пригода тільки починається.",
]

# Завдання для мандрівника
QUEST_TASKS = [
    "Знайди стару карту загубленого міста.",
    "Відшукай таємничий лісовий артефакт.",
    "Перетни міст через Темну річку.",
    "Знайди три магічні кристали.",
    "Розгадай загадку стародавнього провідника."
]

# Предмети інвентарю
INVENTORY_POOL = [
    "Магічний кристал",
    "Залізний меч",
    "Стародавня карта",
    "Зілля зцілення",
    "Чарівний ліхтар",
    "Амулет захисту"
]


def get_guide_title(completed_quests):
    if completed_quests <= 1:
        return "Новачок квесту"
    if completed_quests <= 4:
        return "Досвідчений мандрівник"
    return "Легенда серед провідників"


RIDDLES = [
    {
        "question": "Не має ніг, а йде; не має рота, а каже, коли час рушати в дорогу. Що це?",
        "answer": "годинник",
    },
    {
        "question": "Чим глибше в землю заходиш, тим вище я росту. Хто я?",
        "answer": "яма",
    },
    {
        "question": "Що можна побачити із заплющеними очима?",
        "answer": "сон",
    },
]
# Довідка
HELP_TEXT = (
    "📜 Що вміє твій провідник:\n\n"
    "/start - познайомитися з провідником\n"
    "/help - показати цю довідку\n"
    "/quest - отримати нове завдання\n"
    "/riddle - отримати загадку провідника\n"
    "/progress - переглянути прогрес і наплічник\n"
    "/inventory - переглянути спорядження\n"
    "/app - відкрити мініпрограму LEVEL UP"
)


def webapp_inline_keyboard():
    """Інлайн-кнопка, що відкриває мініпрограму всередині Telegram."""
    if not WEBAPP_URL:
        return None

    keyboard = types.InlineKeyboardMarkup()
    keyboard.add(
        types.InlineKeyboardButton(
            text=WEBAPP_BUTTON_TEXT,
            web_app=types.WebAppInfo(url=WEBAPP_URL),
        )
    )
    return keyboard


def webapp_reply_keyboard():
    """Кнопка під полем вводу. Лише Mini App, відкритий через неї,
    може надсилати дані боту через tg.sendData()."""
    if not WEBAPP_URL:
        return None

    keyboard = types.ReplyKeyboardMarkup(resize_keyboard=True)
    keyboard.add(
        types.KeyboardButton(
            text=WEBAPP_BUTTON_TEXT,
            web_app=types.WebAppInfo(url=WEBAPP_URL),
        )
    )
    return keyboard


def setup_menu_button():
    """Повертає зліва від поля вводу звичайне «Меню» зі списком команд.

    Mini App відкривається лише кнопкою під полем вводу (reply-клавіатура),
    бо тільки так tg.sendData() доставляє квести й спорядження в чат.
    """
    try:
        bot.set_my_commands([
            types.BotCommand("start", "Познайомитися з провідником"),
            types.BotCommand("app", "Відкрити LEVEL UP"),
            types.BotCommand("quest", "Отримати нове завдання"),
            types.BotCommand("progress", "Переглянути прогрес і наплічник"),
            types.BotCommand("inventory", "Переглянути спорядження"),
            types.BotCommand("riddle", "Загадка провідника"),
            types.BotCommand("dice", "Кубик долі"),
            types.BotCommand("help", "Довідка"),
        ])
        bot.set_chat_menu_button(
            menu_button=types.MenuButtonCommands(type="commands")
        )
        print("Кнопку «Меню» встановлено: список команд.")
    except Exception as error:
        print(f"Не вдалося встановити кнопку меню: {error}")


# Команда старту
@bot.message_handler(commands=["start"])
def handle_start(message):
    record = get_or_create_user(users_data, message)
    user_name = record["first_name"]

    if record["completed_quests"] > 0 or record["inventory"]:
        text = (
            f"З поверненням, {user_name}! 🗺️\n\n"
            f"📊 Твоя статистика:\n"
            f"• Виконано квестів: {record['completed_quests']}\n"
            f"• Розгадано загадок: {record['solved_riddles']}\n"
            f"• Предметів в інвентарі: {len(record['inventory'])}"
        )
    else:
        text = (
            f"Вітаю у світі пригод, {user_name}! 🗺️\n\n"
            "Я твій провідник у світі Нексори.\n"
            "Допоможу тобі досліджувати світ і знаходити пригоди!\n\n"
            "Напиши /help, щоб побачити доступні команди."
        )

    save_users_data(users_data)

    # Кнопка під полем вводу: лише через неї Mini App може надсилати дані в чат.
    bot.send_message(
        message.chat.id,
        text,
        reply_markup=webapp_reply_keyboard()
    )


# Команда відкриття мініпрограми
@bot.message_handler(commands=["app"])
def handle_app(message):
    keyboard = webapp_reply_keyboard()

    if keyboard is None:
        bot.send_message(
            message.chat.id,
            "🛠️ Мініпрограма ще не підключена. Спробуй трохи пізніше!"
        )
        return

    # Лише Mini App, відкритий кнопкою під полем вводу, може надсилати
    # квести й спорядження в чат (tg.sendData).
    bot.send_message(
        message.chat.id,
        "✨ Натисни кнопку «🚀 Відкрити LEVEL UP» під полем вводу.\n\n"
        "🎯 Саме через неї квести та спорядження із застосунку "
        "потрапляють у цей чат.",
        reply_markup=keyboard
    )


# Команда допомоги
@bot.message_handler(commands=["help"])
def handle_help(message):
    bot.send_message(message.chat.id, HELP_TEXT)


# Команда отримання завдання
@bot.message_handler(commands=["quest"])
def handle_quest(message):
    record = get_or_create_user(users_data, message)
    quest = random.choice(QUEST_TASKS)

    record["current_quest"] = quest
    record["state"] = "waiting_for_report"
    save_users_data(users_data)

    bot.send_message(
        message.chat.id,
        f"⚔️ Твоє нове завдання:\n\n{quest}\n\n"
        "Виконай квест і надішли мені звіт одним повідомленням!"
    )


# Команда перегляду інвентарю
@bot.message_handler(commands=["inventory" , "bag"])
def handle_inventory(message):
    items = random.sample(INVENTORY_POOL, 3)

    inventory_text = "\n".join(
        f" - {item}" for item in items
    )

    bot.send_message(
        message.chat.id,
        f"🎒 Твій інвентар:\n\n{inventory_text}"
    )


# Команда «Загадка провідника»
@bot.message_handler(commands=["riddle"])
def handle_riddle(message):
    record = get_or_create_user(users_data, message)
    user_id = str(message.from_user.id)
    riddle = random.choice(RIDDLES)

    riddle_attempts[user_id] = 0
    record["current_riddle"] = riddle
    record["state"] = "waiting_for_riddle_answer"
    save_users_data(users_data)

    bot.send_message(
        message.chat.id,
        f"🧩 <b>Загадка провідника:</b>\n\n{riddle['question']}",
        parse_mode="HTML",
    )

# Команда «Кубик долі»
@bot.message_handler(commands=["dice"])
def handle_dice(message):
    # Надсилаємо справжній кубик Telegram
    dice_message = bot.send_dice(
        message.chat.id,
        emoji="🎲"
    )

    # Отримуємо результат кидка (від 1 до 6)
    result = dice_message.dice.value

    # Підбираємо повідомлення залежно від результату
    if result == 1:
        reply = "🍀 Удача тільки прокидається. Попереду ще багато пригод!"
    elif result == 2:
        reply = "🌿 Сьогодні удача на твоєму боці!"
    elif result == 3:
        reply = "✨ Доля посилає тобі добрий знак!"
    elif result == 4:
        reply = "🔥 Твоя удача зростає! Продовжуй шлях!"
    elif result == 5:
        reply = "⚔️ Чудовий результат! Пригода обіцяє бути успішною!"
    else:
        reply = "👑 НЕЙМОВІРНО! Тобі випала максимальна удача!"

    bot.send_message(message.chat.id, reply)


# Команда подарунка з аргументом /gift [ім'я]
@bot.message_handler(commands=["gift"])
def handle_gift(message):
    # Розділяємо команду та ім'я
    parts = (message.text or "").split(maxsplit=1)

    # Перевіряємо, чи вказано ім'я
    if len(parts) < 2 or not parts[1].strip():
        bot.send_message(
            message.chat.id,
            "🎁 Вкажи ім'я отримувача!\n\n"
            "Правильний формат: /gift Ім'я\n"
            "Наприклад: /gift Олена"
        )
        return

    name = parts[1].strip()

    # Перевіряємо, чи ім'я містить лише літери
    if not name.replace(" ", "").isalpha():
        bot.send_message(
            message.chat.id,
            "⚠️ Ім'я має містити лише літери!\n"
            "Наприклад: /gift Олена"
        )
        return

    # Надсилаємо подарунок
    bot.send_message(
        message.chat.id,
        f"🎁 Провідник передає магічний сувенір для {name}!"
    )




















# Прийом даних із Mini App (tg.sendData)
@bot.message_handler(content_types=["web_app_data"])
def handle_web_app_data(message):
    try:
        payload = json.loads(message.web_app_data.data)
    except (ValueError, TypeError):
        payload = {}

    record = get_or_create_user(users_data, message)

    if payload.get("type") == "quest":
        task = payload.get("task", "")
        record["current_quest"] = task
        record["state"] = "waiting_for_report"
        text = (
            "📱 Квест із застосунку отримано!\n\n"
            f"Твоє завдання:\n«{task}»\n\n"
            "Виконай квест і надішли мені звіт одним повідомленням!"
        )
    elif payload.get("type") == "inventory":
        items = payload.get("items", [])

        for item in items:
            if item not in record["inventory"]:
                record["inventory"].append(item)

        if record["inventory"]:
            items_list = "\n".join(f"- {item}" for item in record["inventory"])
        else:
            items_list = "поки порожньо"

        text = f"🎒 Твій наплічник оновлено даними з екрана:\n{items_list}"
    else:
        text = "Отримано невідомий тип даних із застосунку."

    save_users_data(users_data)
    bot.send_message(message.chat.id, text)


# Команда перегляду прогресу
@bot.message_handler(commands=["progress"])
def handle_progress(message):
    record = get_or_create_user(users_data, message)

    if record["inventory"]:
        items_str = "\n".join(f"- {item}" for item in record["inventory"])
    else:
        items_str = "поки порожньо"

    text = (
        f"📊 Прогрес мандрівника {record['first_name']}:\n"
        f"🏅 Звання: {get_guide_title(record['completed_quests'])}\n"
        f"🏆 Виконано квестів: {record['completed_quests']}\n"
        f"🧩 Розгадано загадок: {record['solved_riddles']}\n"
        f"🎒 Наплічник:\n{items_str}"
    )

    save_users_data(users_data)
    bot.send_message(message.chat.id, text)


# Загальний обробник повідомлень
@bot.message_handler(func=lambda message: True)
def handle_any_message(message):
    record = get_or_create_user(users_data, message)

    if (
        record["state"] == "waiting_for_riddle_answer"
        and record["current_riddle"]
    ):
        riddle = record["current_riddle"]
        user_id = str(message.from_user.id)
        answer = (message.text or "").strip().lower()
        correct_answer = riddle["answer"].strip().lower()

        if answer == correct_answer:
            riddle_attempts.setdefault(user_id, 0)
            attempt_number = riddle_attempts[user_id] + 1
            record["solved_riddles"] += 1
            record["current_riddle"] = None
            record["state"] = "idle"
            riddle_attempts.pop(user_id, None)
            save_users_data(users_data)

            reply = (
                f"Вітаю! Ти вгадав загадку з {attempt_number}-ї спроби!\n"
                f"Загалом розгадано загадок: {record['solved_riddles']}"
            )
        else:
            riddle_attempts[user_id] = riddle_attempts.get(user_id, 0) + 1
            reply = "Не зовсім так! Спробуй ще раз або подумай уважніше!"
    elif record["state"] == "waiting_for_report" and record["current_quest"]:
        record["completed_quests"] += 1
        record["current_quest"] = None
        record["state"] = "idle"
        save_users_data(users_data)

        reply = (
            f"✅ Звіт прийнято, {record['first_name']}!\n\n"
            f"Квест виконано. Загалом зараховано квестів: "
            f"{record['completed_quests']}"
        )
    else:
        name = record["first_name"]
        reply = random.choice(GUIDE_REPLIES).format(name=name)

    print(f"Повідомлення від {message.chat.id}: {reply}")
    bot.send_message(message.chat.id, reply)





# Запуск бота
if __name__ == "__main__":
    bot.delete_webhook(drop_pending_updates=True)
    setup_menu_button()

    print("Бот успішно запущений і слухає повідомлення...")

    bot.infinity_polling()
