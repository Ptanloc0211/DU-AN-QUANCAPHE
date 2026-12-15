# Roast & Brew — Coffee Shop Web App

Du an web quan ca phe kien truc tach biet **ReactJS + ASP.NET Core Web API (.NET 10) + SQL Server**, ho tro:
- Khach hang: Xem menu theo danh muc, chon Size / Muc da / Muc duong / Topping, dat hang tai ban / mang di / giao hang, ap ma giam gia (`CHAOQUAN10`, `COFFEE20`), theo doi trang thai don hang.
- Nhan vien / Pha che (POS): Nhan don hang **real-time** qua **SignalR**, cap nhat trang thai (`Pending -> Confirmed -> Brewing -> Ready -> Completed`).
- Admin: Dashboard doanh thu hom nay, them/xoa mon trong menu.

## Cau truc thu muc

```text
coffee-shop/
├── backend/
│   ├── CoffeeShop.sln
│   └── src/
│       ├── CoffeeShop.Domain/          # Entities, Enums
│       ├── CoffeeShop.Application/     # DTOs, Interfaces, Business Services
│       ├── CoffeeShop.Infrastructure/  # EF Core SQL Server, Seeder, JWT, PasswordHasher
│       └── CoffeeShop.API/             # Controllers, SignalR OrderHub, Middlewares
├── frontend/
│   └── src/
│       ├── api/                        # Axios instance + JWT refresh interceptor
│       ├── stores/                     # Zustand (authStore, cartStore)
│       ├── layouts/                    # MainLayout
│       ├── routes/                     # ProtectedRoute
│       └── features/                   # auth, menu, cart-checkout, orders, pos, admin
└── database/
    └── schema.sql                      # Script DDL SQL Server tham khao
```

## Huong dan chay du an

### 1. Chay Backend (ASP.NET Core Web API + SQL Server)
1. Kiem tra chuoi ket noi SQL Server trong `backend/src/CoffeeShop.API/appsettings.json` (mac dinh dung `(localdb)\mssqllocaldb`). Neu dung SQL Server Express hoac SQL Server local khac, hay cap nhat `ConnectionStrings:DefaultConnection`.
2. Mo terminal tai `backend/`:
   ```bash
   dotnet restore
   dotnet run --project src/CoffeeShop.API --urls "http://localhost:5000"
   ```
   > Khi chay o moi truong Development, API se tu dong tao database `CoffeeShopDb` (neu chua co) va seed san du lieu mau (Menu, Topping, Ban, Voucher, Tai khoan).

### 2. Chay Frontend (ReactJS + Vite)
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
