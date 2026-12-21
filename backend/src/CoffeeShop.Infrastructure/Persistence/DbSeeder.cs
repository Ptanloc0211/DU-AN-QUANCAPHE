using CoffeeShop.Application.Interfaces;
using CoffeeShop.Domain.Entities;
using CoffeeShop.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace CoffeeShop.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext context, IPasswordHasher passwordHasher)
    {
        if (!await context.Users.AnyAsync())
        {
            context.Users.AddRange(
                new User
                {
                    FullName = "Admin Quán Cà Phê",
                    Email = "admin@coffeeshop.vn",
                    PhoneNumber = "0900000001",
                    PasswordHash = passwordHasher.Hash("Admin@123"),
                    Role = UserRole.Admin
                },
                new User
                {
                    FullName = "Nhân Viên Pha Chế",
                    Email = "staff@coffeeshop.vn",
                    PhoneNumber = "0900000002",
                    PasswordHash = passwordHasher.Hash("Staff@123"),
                    Role = UserRole.Staff
                },
                new User
                {
                    FullName = "Nguyễn Văn Khách",
                    Email = "customer@coffeeshop.vn",
                    PhoneNumber = "0900000003",
                    PasswordHash = passwordHasher.Hash("Customer@123"),
                    Role = UserRole.Customer,
                    LoyaltyPoints = 25
                }
            );
        }

        if (!await context.Categories.AnyAsync())
        {
            var catCoffee = new Category { Name = "Cà Phê", Description = "Cà phê phin & Espresso", DisplayOrder = 1 };
            var catTea = new Category { Name = "Trà Trái Cây & Trà Sữa", Description = "Trà thanh mát & trà sữa đậm vị", DisplayOrder = 2 };
            var catCake = new Category { Name = "Bánh Ngọt", Description = "Bánh ăn kèm cà phê", DisplayOrder = 3 };

            context.Categories.AddRange(catCoffee, catTea, catCake);

            context.Products.AddRange(
                new Product
                {
                    Category = catCoffee,
                    Name = "Cà Phê Sữa Đá",
                    Description = "Cà phê Robusta rang mộc pha phin truyền thống kết hợp sữa đặc.",
                    ImageUrl = "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "S", Price = 29000, IsDefault = false },
                        new ProductVariant { SizeName = "M", Price = 35000, IsDefault = true },
                        new ProductVariant { SizeName = "L", Price = 42000, IsDefault = false }
                    ]
                },
                new Product
                {
                    Category = catCoffee,
                    Name = "Bạc Xỉu",
                    Description = "Nhiều sữa tươi béo ngậy hòa quyện cùng chút cà phê thơm.",
                    ImageUrl = "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "M", Price = 35000, IsDefault = true },
                        new ProductVariant { SizeName = "L", Price = 42000, IsDefault = false }
                    ]
                },
                new Product
                {
                    Category = catCoffee,
                    Name = "Caramel Macchiato",
                    Description = "Espresso nóng hoặc đá cùng sữa tươi tạo bọt mịn và sốt caramel.",
                    ImageUrl = "https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "M", Price = 49000, IsDefault = true },
                        new ProductVariant { SizeName = "L", Price = 55000, IsDefault = false }
                    ]
                },
                new Product
                {
                    Category = catTea,
                    Name = "Trà Đào Cam Sả",
                    Description = "Trà đen ủ lạnh kết hợp đào miếng giòn, cam vàng và hương sả.",
                    ImageUrl = "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "M", Price = 45000, IsDefault = true },
                        new ProductVariant { SizeName = "L", Price = 52000, IsDefault = false }
                    ]
                },
                new Product
                {
                    Category = catTea,
                    Name = "Trà Sữa Ô Long Nướng",
                    Description = "Trà Ô Long rang thơm kết hợp kem sữa béo ngọt dịu.",
                    ImageUrl = "https://images.unsplash.com/photo-1558857563-b371033873b8?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "M", Price = 45000, IsDefault = true },
                        new ProductVariant { SizeName = "L", Price = 55000, IsDefault = false }
                    ]
                },
                new Product
                {
                    Category = catCake,
                    Name = "Croissant Bơ Pháp",
                    Description = "Bánh sừng bò ngàn lớp giòn tan, thơm lừng mùi bơ.",
                    ImageUrl = "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600",
                    Variants =
                    [
                        new ProductVariant { SizeName = "Standard", Price = 39000, IsDefault = true }
                    ]
                }
            );
        }

        if (!await context.Toppings.AnyAsync())
        {
            context.Toppings.AddRange(
                new Topping { Name = "Trân châu trắng", Price = 10000 },
                new Topping { Name = "Kem Cheese (Macchiato)", Price = 12000 },
                new Topping { Name = "Thạch cà phê", Price = 8000 },
                new Topping { Name = "Thêm Shot Espresso", Price = 15000 }
            );
        }

        if (!await context.CafeTables.AnyAsync())
        {
            for (var i = 1; i <= 6; i++)
            {
                context.CafeTables.Add(new CafeTable
                {
                    TableCode = $"B0{i}",
                    Name = $"Bàn {i:00}",
                    Capacity = i <= 4 ? 4 : 6,
                    Status = TableStatus.Available
                });
            }
        }

        if (!await context.Vouchers.AnyAsync())
        {
            context.Vouchers.AddRange(
                new Voucher
                {
                    Code = "CHAOQUAN10",
                    DiscountPercent = 10,
                    MaxDiscountAmount = 30000,
                    MinOrderAmount = 50000,
                    RemainingQuantity = 100,
                    ExpiresAt = DateTime.UtcNow.AddMonths(6),
                    IsActive = true
                },
                new Voucher
                {
                    Code = "COFFEE20",
                    DiscountPercent = 20,
                    MaxDiscountAmount = 50000,
                    MinOrderAmount = 120000,
                    RemainingQuantity = 50,
                    ExpiresAt = DateTime.UtcNow.AddMonths(3),
                    IsActive = true
                }
            );
        }

        await context.SaveChangesAsync();
    }
}
