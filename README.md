# Roast & Brew — Coffee Shop Web App

Du an web quan ca phe kien truc tach biet **ReactJS + ASP.NET Core Web API (.NET 10) + PostgreSQL**, ho tro:
- Khach hang: Xem menu theo danh muc, chon Size / Muc da / Muc duong / Topping, dat hang tai ban / mang di / giao hang, ap ma giam gia (`CHAOQUAN10`, `COFFEE20`), theo doi trang thai don hang.
- Nhan vien / Pha che (POS): Nhan don hang **real-time** qua **SignalR**, cap nhat trang thai (`Pending -> Confirmed -> Brewing -> Ready -> Completed`).
- Admin: Dashboard doanh thu hom nay, them/xoa mon trong menu.

## Cau truc thu muc

```text
coffee-shop/
├── backend/
│   ├── CoffeeShop.slnx
│   └── src/
│       ├── CoffeeShop.Domain/          # Entities, Enums
│       ├── CoffeeShop.Application/     # DTOs, Interfaces, Business Services
│       ├── CoffeeShop.Infrastructure/  # EF Core PostgreSQL (Npgsql), Seeder, JWT, PasswordHasher
│       └── CoffeeShop.API/             # Controllers, SignalR OrderHub, Middlewares
├── frontend/
│   └── src/
│       ├── api/                        # Axios instance + JWT refresh interceptor
│       ├── stores/                     # Zustand (authStore, cartStore)
│       ├── layouts/                    # MainLayout
│       ├── routes/                     # ProtectedRoute
│       └── features/                   # auth, menu, cart-checkout, orders, pos, admin
└── database/
    ├── schema.sql                      # Script DDL PostgreSQL (snake_case, khop EF Core)
    └── seed.sql                        # Du lieu mau menu, topping, ban, voucher cho PostgreSQL
```

## Huong dan chay du an

### 1. Chuan bi Database PostgreSQL
1. Tao database trong PostgreSQL (bang pgAdmin, DBeaver, hoac `psql`):
   ```sql
   CREATE DATABASE coffee_shop_db;
   ```
2. (Tuy chon) Neu muon tao bang thu cong truoc, ket noi vao `coffee_shop_db` va chay lan luot:
   - `database/schema.sql`
   - `database/seed.sql`
3. Cap nhat chuoi ket noi PostgreSQL (Host, Port, Database, Username, Password) trong `backend/src/CoffeeShop.API/appsettings.json`:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Host=localhost;Port=5432;Database=coffee_shop_db;Username=postgres;Password=postgres"
   }
   ```

### 2. Chay Backend (ASP.NET Core Web API)
Mo terminal tai `backend/`:
```bash
dotnet restore
dotnet run --project src/CoffeeShop.API --urls "http://localhost:5000"
```
> Khi chay o moi truong Development, API se tu dong tao bang (neu chua co) va seed san du lieu mau (Menu, Topping, Ban, Voucher, Tai khoan Demo).

### 3. Chay Frontend (ReactJS + Vite)
Mo terminal moi tai `frontend/`:
```bash
npm install
npm run dev
```
Truy cap trinh duyet: `http://localhost:5173`

## Tai khoan Demo (duoc seed tu dong)
| Vai tro | Email | Mat khau |
| :--- | :--- | :--- |
| Admin | `admin@coffeeshop.vn` | `Admin@123` |
| Nhan vien POS | `staff@coffeeshop.vn` | `Staff@123` |
| Khach hang | `customer@coffeeshop.vn` | `Customer@123` |
