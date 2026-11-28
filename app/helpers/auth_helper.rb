require_relative "../lib/session_token"

module AuthHelper
  # Возвращает user_id из валидного токена, либо прерывает запрос 401 / 403
  def current_user_id!
    header = request.env["HTTP_AUTHORIZATION"].to_s
    token = header.sub(/\ABearer\s+/i, "").strip

    halt 401, { ok: false, error: "unauthorized" }.to_json if token.empty?

    user_id = SessionToken.verify(token)
    halt 401, { ok: false, error: "invalid or expired token" }.to_json if user_id.nil?

    # Забаненный пользователь не может пользоваться API, даже с действующим токеном
    if User.where(id: user_id).where.not(banned_at: nil).exists?
      halt 403, { ok: false, error: "banned" }.to_json
    end

    user_id
  end
end