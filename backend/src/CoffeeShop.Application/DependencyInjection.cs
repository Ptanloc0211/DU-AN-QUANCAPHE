using CoffeeShop.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace CoffeeShop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AuthService>();
        services.AddScoped<UserService>();
        services.AddScoped<MenuService>();
        services.AddScoped<OrderService>();
        return services;
    }
}
