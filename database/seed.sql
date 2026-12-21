-- Dữ liệu mẫu cho PostgreSQL (tùy chọn chạy thủ công; Backend cũng tự động seed khi khởi động Development)

INSERT INTO categories (id, name, description, display_order, is_active, created_at)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'Cà Phê', 'Cà phê phin & Espresso', 1, TRUE, NOW()),
    ('11111111-1111-1111-1111-111111111102', 'Trà Trái Cây & Trà Sữa', 'Trà thanh mát & trà sữa đậm vị', 2, TRUE, NOW()),
    ('11111111-1111-1111-1111-111111111103', 'Bánh Ngọt', 'Bánh ăn kèm cà phê', 3, TRUE, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, category_id, name, description, image_url, is_available, created_at)
VALUES
    ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Cà Phê Sữa Đá', 'Cà phê Robusta rang mộc pha phin truyền thống kết hợp sữa đặc.', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600', TRUE, NOW()),
    ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111101', 'Bạc Xỉu', 'Nhiều sữa tươi béo ngậy hòa quyện cùng chút cà phê thơm.', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600', TRUE, NOW()),
    ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111101', 'Caramel Macchiato', 'Espresso nóng hoặc đá cùng sữa tươi tạo bọt mịn và sốt caramel.', 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=600', TRUE, NOW()),
    ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111102', 'Trà Đào Cam Sả', 'Trà đen ủ lạnh kết hợp đào miếng giòn, cam vàng và hương sả.', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600', TRUE, NOW()),
    ('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111102', 'Trà Sữa Ô Long Nướng', 'Trà Ô Long rang thơm kết hợp kem sữa béo ngọt dịu.', 'https://images.unsplash.com/photo-1558857563-b371033873b8?w=600', TRUE, NOW()),
    ('22222222-2222-2222-2222-222222222206', '11111111-1111-1111-1111-111111111103', 'Croissant Bơ Pháp', 'Bánh sừng bò ngàn lớp giòn tan, thơm lừng mùi bơ.', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600', TRUE, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (id, product_id, size_name, price, is_default, created_at)
VALUES
    ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'S', 29000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'M', 35000, TRUE, NOW()),
    ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222201', 'L', 42000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222202', 'M', 35000, TRUE, NOW()),
    ('33333333-3333-3333-3333-333333333305', '22222222-2222-2222-2222-222222222202', 'L', 42000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333306', '22222222-2222-2222-2222-222222222203', 'M', 49000, TRUE, NOW()),
    ('33333333-3333-3333-3333-333333333307', '22222222-2222-2222-2222-222222222203', 'L', 55000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333308', '22222222-2222-2222-2222-222222222204', 'M', 45000, TRUE, NOW()),
    ('33333333-3333-3333-3333-333333333309', '22222222-2222-2222-2222-222222222204', 'L', 52000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333310', '22222222-2222-2222-2222-222222222205', 'M', 45000, TRUE, NOW()),
    ('33333333-3333-3333-3333-333333333311', '22222222-2222-2222-2222-222222222205', 'L', 55000, FALSE, NOW()),
    ('33333333-3333-3333-3333-333333333312', '22222222-2222-2222-2222-222222222206', 'Standard', 39000, TRUE, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO toppings (id, name, price, is_available, created_at)
VALUES
    ('44444444-4444-4444-4444-444444444401', 'Trân châu trắng', 10000, TRUE, NOW()),
    ('44444444-4444-4444-4444-444444444402', 'Kem Cheese (Macchiato)', 12000, TRUE, NOW()),
    ('44444444-4444-4444-4444-444444444403', 'Thạch cà phê', 8000, TRUE, NOW()),
    ('44444444-4444-4444-4444-444444444404', 'Thêm Shot Espresso', 15000, TRUE, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO cafe_tables (id, table_code, name, capacity, status, created_at)
VALUES
    ('55555555-5555-5555-5555-555555555501', 'B01', 'Bàn 01', 4, 0, NOW()),
    ('55555555-5555-5555-5555-555555555502', 'B02', 'Bàn 02', 4, 0, NOW()),
    ('55555555-5555-5555-5555-555555555503', 'B03', 'Bàn 03', 4, 0, NOW()),
    ('55555555-5555-5555-5555-555555555504', 'B04', 'Bàn 04', 4, 0, NOW()),
    ('55555555-5555-5555-5555-555555555505', 'B05', 'Bàn 05', 6, 0, NOW()),
    ('55555555-5555-5555-5555-555555555506', 'B06', 'Bàn 06', 6, 0, NOW())
ON CONFLICT (table_code) DO NOTHING;

INSERT INTO vouchers (id, code, discount_percent, max_discount_amount, min_order_amount, remaining_quantity, expires_at, is_active, created_at)
VALUES
    ('66666666-6666-6666-6666-666666666601', 'CHAOQUAN10', 10, 30000, 50000, 100, NOW() + INTERVAL '6 months', TRUE, NOW()),
    ('66666666-6666-6666-6666-666666666602', 'COFFEE20', 20, 50000, 120000, 50, NOW() + INTERVAL '3 months', TRUE, NOW())
ON CONFLICT (code) DO NOTHING;
