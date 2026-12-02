
import random
import telebot

from config import BOT_TOKEN

bot = telebot.TeleBot(BOT_TOKEN)

# Відповіді на різні емоції
MOOD_REPLIES = {
    "втомився": "Присядь біля багаття. Навіть найдовша стежка пробачає паузу — відпочинь, я посторожую.",
    "радію": "Нехай ця радість світить яскравіше за ліхтар. Запам'ятай цю мить, вона поведе тебе далі.",
    "боюся": "Страх — лише тінь попереду вогню. Я поруч. Дихай повільно, і темрява відступить на крок.",
}

# Секретне слово
SECRET_WORD = "світлячок"

EASTER_EGG_REPLY = (
    "Ти вимовив забуте слово. За мапою спалахує схований шлях: "
    "провідник Нексори чекав саме тебе."
)

# Звичайні відповіді
DEFAULT_REPLIES = [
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

# Довідка
HELP_TEXT = (
    "📜 Що вміє твій провідник:\n\n"
    "/start - познайомитися з провідником\n"
    "/help - показати цю довідку\n"
    "/quest - отримати нове завдання\n"
    "/inventory - переглянути спорядження"
)


# Команда старту
@bot.message_handler(commands=["start"])
def handle_start(message):
    user_name = message.from_user.first_name or "мандрівнику"

    text = (
        f"Вітаю у світі пригод, {user_name}! 🗺️\n\n"
        "Я твій провідник у світі Нексори.\n"
        "Допоможу тобі досліджувати світ і знаходити пригоди!\n\n"
        "Напиши /help, щоб побачити доступні команди."
    )

    bot.send_message(message.chat.id, text)


# Команда допомоги
@bot.message_handler(commands=["help"])
def handle_help(message):
    bot.send_message(message.chat.id, HELP_TEXT)


# Команда отримання завдання
@bot.message_handler(commands=["quest"])
def handle_quest(message):
    quest = random.choice(QUEST_TASKS)

    bot.send_message(
        message.chat.id,
        f"⚔️ Твоє нове завдання:\n\n{quest}"
    )


# Команда перегляду інвентарю
@bot.message_handler(commands=["inventory"])
def handle_inventory(message):
    items = random.sample(INVENTORY_POOL, 3)

    inventory_text = "\n".join(
        f" - {item}" for item in items
    )

    bot.send_message(
        message.chat.id,
        f"🎒 Твій інвентар:\n\n{inventory_text}"
    )


# Загальний обробник повідомлень
@bot.message_handler(func=lambda message: True)
def handle_any_message(message):

    text = (message.text or "").lower()

    if SECRET_WORD in text:
        reply = EASTER_EGG_REPLY
    else:
        reply = None

        for mood, mood_reply in MOOD_REPLIES.items():
            if mood in text:
                reply = mood_reply
                break

        if reply is None:
            name = "мандрівнику"

            if message.from_user and message.from_user.first_name:
                name = message.from_user.first_name

            reply = random.choice(DEFAULT_REPLIES).format(name=name)

    print(f"Повідомлення від {message.chat.id}: {reply}")
    bot.send_message(message.chat.id, reply)


# Запуск бота
if __name__ == "__main__":
    bot.delete_webhook(drop_pending_updates=True)

    print("Бот успішно запущений і слухає повідомлення...")

    bot.infinity_polling()

