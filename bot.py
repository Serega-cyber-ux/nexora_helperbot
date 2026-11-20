import random

import telebot

from config import BOT_TOKEN

bot = telebot.TeleBot(BOT_TOKEN)

MOOD_REPLIES = {
    "втомився": "Присядь біля багаття. Навіть найдовша стежка пробачає паузу — відпочинь, я посторожую.",
    "радію": "Нехай ця радість світить яскравіше за ліхтар. Запам'ятай цю мить, вона поведе тебе далі.",
    "боюся": "Страх — лише тінь попереду вогню. Я поруч. Дихай повільно, і темрява відступить на крок.",
}

DEFAULT_REPLIES = [
    "Стежка кличе далі. Тримай ліхтар вище — тіні люблять ховатися під ногами.",
    "Вітер з гір шепоче старі імена. Слухай уважно, мандрівнику, і не збивайся зі шляху.",
    "За цим поворотом карта мовчить. Довірся інстинкту: правильна дорога завжди трохи страшніша.",
    "Я чую тебе. Багаття ще тепле, а пригода тільки розплющує очі.",
]

@bot.message_handler(func=lambda message: True)

def handle_any_message(message):

    text = (message.text or "").lower()
    reply = None

    for mood, mood_reply in MOOD_REPLIES.items():
        if mood in text:
            reply = mood_reply
            break

    if reply is None:
        reply = random.choice(DEFAULT_REPLIES)

    print(f"Повідомлення від {message.chat.id}: {reply}")
    bot.send_message(message.chat.id, reply)

if __name__ == "__main__":

    bot.delete_webhook(drop_pending_updates=True)
    print("Бот успішно запущений і слухає повідомлення...")

    bot.infinity_polling()
