using System.Net;
using System.Net.Mail;

namespace ReactApp1.Server.Services;

public interface IEmailSender
{
    Task SendAsync(string to, string subject, string body, CancellationToken ct);
}

/// ارسال ایمیل با SMTP. تنظیمات: Smtp:Host, Smtp:Port, Smtp:User, Smtp:Password, Smtp:From, Smtp:EnableSsl.
/// بدون Smtp:Host ایمیلی ارسال نمی‌شود (فقط هشدار در لاگ) تا برنامه در توسعه بدون SMTP هم کار کند.
public class EmailSender(IConfiguration config, ILogger<EmailSender> log) : IEmailSender
{
    public async Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        var host = config["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(host))
        {
            log.LogWarning("Smtp:Host تنظیم نشده؛ ایمیل «{Subject}» ارسال نشد.", subject);
            return;
        }

        var from = config["Smtp:From"] ?? config["Smtp:User"] ?? throw new InvalidOperationException("Smtp:From تنظیم نشده است.");
        using var client = new SmtpClient(host, config.GetValue("Smtp:Port", 587))
        {
            EnableSsl = config.GetValue("Smtp:EnableSsl", true),
            Credentials = string.IsNullOrEmpty(config["Smtp:User"]) ? null : new NetworkCredential(config["Smtp:User"], config["Smtp:Password"]),
        };
        using var msg = new MailMessage(from, to, subject, body) { BodyEncoding = System.Text.Encoding.UTF8, SubjectEncoding = System.Text.Encoding.UTF8 };
        await client.SendMailAsync(msg, ct);
    }
}
