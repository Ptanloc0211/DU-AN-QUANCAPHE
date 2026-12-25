using CoffeeShop.Application.Common;
using CoffeeShop.Application.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace CoffeeShop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.TryAddSingleton(new VietQrOptions());
        services.AddScoped<AuthService>();
        services.AddScoped<MenuService>();
        services.AddScoped<OrderService>();
        return services;
    }
}
