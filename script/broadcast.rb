#!/usr/bin/env ruby
# Рассылка сообщения всем пользователям бота.
#
#   bundle exec ruby script/broadcast.rb                  # просмотр: покажет текст и число получателей, ничего не отправит
#   bundle exec ruby script/broadcast.rb --test TG_ID     # отправит только одному человеку (сначала себе)
#   bundle exec ruby script/broadcast.rb --send           # отправит всем (спросит подтверждение)
#
# Забаненные пользователи пропускаются. Тем, кто ни разу не запускал бота
# или заблокировал его, Telegram сообщение не доставит, это нормально.

ENV["RACK_ENV"] ||= "production"
require "dotenv/load"
require "net/http"
require "json"
require "uri"
require_relative "../app"

# Текст рассылки. Меняй здесь.
TEXT = <<~TXT.strip
  🛠 Технические работы завершены

  Мы исправили проблемы, из-за которых у некоторых приложение могло не загружаться или работать с ошибками. Если у вас что-то не получалось, откройте приложение ещё раз.

  Если что-то всё ещё не работает, напишите мне: @tagmmsk
TXT

TOKEN  = ENV.fetch("BOT_TOKEN")
WEBAPP = ENV["WEBAPP_URL"]

def tg_send(chat_id)
  uri = URI("https://api.telegram.org/bot#{TOKEN}/sendMessage")
  body = { chat_id: chat_id, text: TEXT }
  if WEBAPP && !WEBAPP.empty?
    body[:reply_markup] = {
      inline_keyboard: [[{ text: "🎁 Открыть приложение", web_app: { url: WEBAPP } }]]
    }
  end
  res = Net::HTTP.post(uri, body.to_json, "Content-Type" => "application/json")
  data = begin
    JSON.parse(res.body)
  rescue JSON::ParserError
    {}
  end
  [res.code.to_i, data]
end

# Возвращает :ok, :blocked (пользователь не получает сообщения от бота) или :failed
def deliver(chat_id)
  3.times do
    code, data = tg_send(chat_id)
    return :ok if code == 200
    return :blocked if code == 403

    if code == 429
      wait = data.dig("parameters", "retry_after").to_i
      sleep([wait, 1].max + 1)
      next
    end

    warn "[broadcast] #{chat_id}: #{code} #{data['description']}"
    return :failed
  end
  :failed
end

def recipients
  User.where(banned_at: nil).where.not(telegram_id: nil).pluck(:telegram_id)
end

mode = ARGV[0]

case mode
when "--test"
  tg_id = ARGV[1].to_s
  abort "Укажи telegram_id: bundle exec ruby script/broadcast.rb --test 123456789" if tg_id.empty?
  puts "Результат: #{deliver(tg_id.to_i)}"

when "--send"
  ids = recipients
  puts "Текст сообщения:\n\n#{TEXT}\n\n"
  print "Отправить #{ids.size} пользователям? Напиши yes: "
  abort "Отменено." unless STDIN.gets.to_s.strip == "yes"

  stats = Hash.new(0)
  ids.each_with_index do |id, i|
    stats[deliver(id)] += 1
    sleep 0.1 # не превышаем лимиты Telegram
    puts "#{i + 1}/#{ids.size}" if ((i + 1) % 50).zero?
  end

  puts "Готово. Доставлено: #{stats[:ok]}, не доставлено (бот заблокирован или не запускался): #{stats[:blocked]}, ошибок: #{stats[:failed]}"

else
  puts "Текст сообщения:\n\n#{TEXT}\n\n"
  puts "Получателей: #{recipients.size}"
  puts "Это просмотр, ничего не отправлено."
  puts "Проверка на себе:  bundle exec ruby script/broadcast.rb --test ТВОЙ_TELEGRAM_ID"
  puts "Отправка всем:     bundle exec ruby script/broadcast.rb --send"
end