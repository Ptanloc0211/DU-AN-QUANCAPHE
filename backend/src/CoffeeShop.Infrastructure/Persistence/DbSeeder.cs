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
                    FullName = "Admin Quan Ca Phe",
                    Email = "admin@coffeeshop.vn",
                    PhoneNumber = "0900000001",
                    PasswordHash = passwordHasher.Hash("Admin@123"),
                    Role = UserRole.Admin
                },
                new User
                {
                    FullName = "Nhan Vien Pha Che",
                    Email = "staff@coffeeshop.vn",
                    PhoneNumber = "0900000002",
                    PasswordHash = passwordHasher.Hash("Staff@123"),
                    Role = UserRole.Staff
                },
                new User
                {
                    FullName = "Nguyen Van Khach",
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
            var catCoffee = new Category { Name = "Ca Phe", Description = "Ca phe phin & Espresso", DisplayOrder = 1 };
            var catTea = new Category { Name = "Tra Trai Cay & Tra Sua", Description = "Tra thanh mat & tra sua dam vi", DisplayOrder = 2 };
            var catCake = new Category { Name = "Banh Ngot", Description = "Banh an kem ca phe", DisplayOrder = 3 };

            context.Categories.AddRange(catCoffee, catTea, catCake);

            context.Products.AddRange(
                new Product
                {
                    Category = catCoffee,
                    Name = "Ca Phe Sua Da",
                    Description = "Ca phe Robusta rang moc pha phin truyen thong ket hop sua dac.",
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
                    Name = "Bac Xiu",
                    Description = "Nhieu sua tuoi beo ngay hoa quyen cung chut ca phe thom.",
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
                    Description = "Espresso nong hoac da cung sua tuoi tao bot min va sot caramel.",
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
                    Name = "Tra Dao Cam Sa",
                    Description = "Tra den u lanh ket hop dao mieng gion, cam vang va huong sa.",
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
                    Name = "Tra Sua O Long Nuong",
                    Description = "Tra O Long rang thom ket hop kem sua beo ngot diu.",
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
                    Name = "Croissant Bo Phap",
                    Description = "Banh sung bo ngan lop gion tan, thom lung mui bo.",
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
                new Topping { Name = "Tran chau trang", Price = 10000 },
                new Topping { Name = "Kem Cheese (Macchiato)", Price = 12000 },
                new Topping { Name = "Thach ca phe", Price = 8000 },
                new Topping { Name = "Them Shot Espresso", Price = 15000 }
            );
        }

        if (!await context.CafeTables.AnyAsync())
        {
            for (var i = 1; i <= 6; i++)
            {
                context.CafeTables.Add(new CafeTable
                {
                    TableCode = $"B0{i}",
                    Name = $"Ban {i:00}",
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
