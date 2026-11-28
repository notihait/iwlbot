class AddBannedAtToUsers < ActiveRecord::Migration[7.2]
  def change
    add_column :users, :banned_at, :datetime
  end
end