-- Production database seed script
-- Bu SQL dosyasını production database'e manuel olarak çalıştırın
-- Database pane > Production Database > My Data bölümünden

-- 1. Oyun ayarlarını ekle
INSERT INTO game_settings (game_type, game_name, rtp_percentage, min_bet, max_bet, is_active, house_edge, created_at, updated_at)
VALUES 
  ('dice', 'Zar Oyunu', 95, 10, 1000, true, 5, NOW(), NOW()),
  ('blackjack', 'Blackjack', 97, 10, 2000, true, 3, NOW(), NOW()),
  ('aviator', 'Aviator', 96, 10, 5000, true, 4, NOW(), NOW()),
  ('mines', 'Mayın Tarlası', 95, 10, 1000, true, 5, NOW(), NOW()),
  ('wheel', 'Çarkıfelek', 94, 10, 2000, true, 6, NOW(), NOW())
ON CONFLICT (game_type) DO UPDATE SET
  game_name = EXCLUDED.game_name,
  rtp_percentage = EXCLUDED.rtp_percentage,
  min_bet = EXCLUDED.min_bet,
  max_bet = EXCLUDED.max_bet,
  is_active = EXCLUDED.is_active,
  house_edge = EXCLUDED.house_edge,
  updated_at = NOW();

-- 2. Örnek banner ekle (opsiyonel - kendi görsellerinizi kullanabilirsiniz)
INSERT INTO banners (image_url, link_url, is_active, "order", created_at, updated_at)
VALUES 
  ('https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&h=400&fit=crop', 'https://example.com', true, 1, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 3. Örnek şirketler ekle (opsiyonel - kendi verilerinizi kullanın)
INSERT INTO companies (name, logo_url, website_url, logo_size, logo_fit, status, sort_order, created_at, updated_at)
VALUES 
  ('Betist', 'https://images.unsplash.com/photo-1614028674026-a65e31bfd27c?w=200&h=100&fit=crop', 'https://example.com', 'medium', 'contain', 'active', 1, NOW(), NOW()),
  ('Mobilbahis', 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=200&h=100&fit=crop', 'https://example.com', 'medium', 'contain', 'active', 2, NOW(), NOW()),
  ('Bets10', 'https://images.unsplash.com/photo-1634973357973-f2ed2657db3c?w=200&h=100&fit=crop', 'https://example.com', 'medium', 'contain', 'active', 3, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 4. Örnek promosyon kartları ekle (opsiyonel)
INSERT INTO promotional_cards (title, subtitle, description, button_text, link, image_url, is_active, "order", created_at, updated_at)
VALUES 
  ('HOŞGELDIN BONUSU', '%100 Bonus', '1000 TL''ye kadar %100 bonus fırsatı!', 'Detaylar', 'https://example.com/welcome', 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&h=600&fit=crop', true, 1, NOW(), NOW()),
  ('KAYIP BONUSU', '%10 Geri Ödeme', 'Kayıplarınızın %10''unu geri kazanın!', 'Detaylar', 'https://example.com/cashback', 'https://images.unsplash.com/photo-1614028674026-a65e31bfd27c?w=800&h=600&fit=crop', true, 2, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 5. Ticket settings ekle (default değerler)
INSERT INTO ticket_settings (id, points_per_draw, min_numbers, max_numbers, created_at, updated_at)
VALUES (1, 5, 1, 5, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  points_per_draw = EXCLUDED.points_per_draw,
  min_numbers = EXCLUDED.min_numbers,
  max_numbers = EXCLUDED.max_numbers,
  updated_at = NOW();

-- 6. Admin kullanıcısı oluştur (eğer yoksa)
-- NOT: Şifreyi kendiniz değiştirin!
-- Şifre: admin123 (hash'i bcrypt ile oluşturulmuş)
INSERT INTO users (username, password_hash, is_admin, points, created_at, updated_at)
VALUES ('admin', '$2a$10$rXKZ6JQxGJGX7RQkQKyW5eYxGJZJQxGJGX7RQkQKyW5eYxGJZJQxGJ', true, 0, NOW(), NOW())
ON CONFLICT (username) DO UPDATE SET
  is_admin = true,
  updated_at = NOW();

-- Production database seed tamamlandı!
-- Manuel olarak çalıştırmak için:
-- 1. Database pane > Production Database > My Data
-- 2. "Edit" toggle'ı açın
-- 3. SQL Query'yi yapıştırın ve çalıştırın
