namespace CoffeeShop.Application.Common;

public class VietQrOptions
{
    public string BankId { get; set; } = "MB";
    public string AccountNo { get; set; } = "0123456789";
    public string AccountName { get; set; } = "ROAST AND BREW";
    public string Template { get; set; } = "compact2";

    public string BuildQrCodeUrl(decimal amount, string orderCode)
    {
        var vndAmount = (long)Math.Round(Math.Max(0, amount), 0, MidpointRounding.AwayFromZero);
        var encodedInfo = Uri.EscapeDataString(orderCode);
        var encodedName = Uri.EscapeDataString(AccountName);
        return $"https://img.vietqr.io/image/{BankId}-{AccountNo}-{Template}.png?amount={vndAmount}&addInfo={encodedInfo}&accountName={encodedName}";
    }
}
