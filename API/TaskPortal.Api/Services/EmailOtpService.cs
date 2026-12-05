using System.Collections.Concurrent;
using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;

namespace TaskPortal.Api.Services;

public class EmailOtpService
{
    private record OtpEntry(string Code, DateTimeOffset ExpiresAt);

    private static readonly ConcurrentDictionary<string, OtpEntry> _otpStore = new();
    private readonly IConfiguration _config;

    public EmailOtpService(IConfiguration config)
    {
        _config = config;
    }

    public async Task SendOtpAsync(string email, string purpose)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var otp = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        var storeKey = $"{purpose.Trim().ToLowerInvariant()}:{normalizedEmail}";

        _otpStore[storeKey] = new OtpEntry(otp, DateTimeOffset.UtcNow.AddMinutes(5));

        var host = _config["SMTP_HOST"] ?? "smtp.gmail.com";
        var port = int.TryParse(_config["SMTP_PORT"], out var p) ? p : 587;
        var user = _config["SMTP_USER"] ?? throw new InvalidOperationException("SMTP_USER is not configured.");
        var pass = _config["SMTP_PASS"] ?? throw new InvalidOperationException("SMTP_PASS is not configured.");
        var fromName = _config["SMTP_FROM_NAME"] ?? "Integro";

        var isRegister = string.Equals(purpose, "register", StringComparison.OrdinalIgnoreCase);
        var subject = isRegister
            ? "Integro - Verify Your Email Address"
            : "Integro - Password Reset OTP";

        var actionText = isRegister ? "account registration" : "password reset";

        var body = $@"
            <div style='font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;'>
                <h2 style='color: #1d4ed8; margin-bottom: 8px;'>Integro Verification Code</h2>
                <p style='color: #374151; font-size: 14px;'>Use the 6-digit OTP below to complete your {actionText}:</p>
                <div style='font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827; background: #f3f4f6; padding: 12px 16px; text-align: center; border-radius: 6px; margin: 16px 0;'>
                    {otp}
                </div>
                <p style='color: #6b7280; font-size: 12px;'>This code is valid for 5 minutes. Do not share it with anyone.</p>
            </div>";

        using var client = new SmtpClient(host, port)
        {
            Credentials = new NetworkCredential(user, pass),
            EnableSsl = true,
            Timeout = 15000
        };

        using var message = new MailMessage
        {
            From = new MailAddress(user, fromName),
            Subject = subject,
            Body = body,
            IsBodyHtml = true
        };
        message.To.Add(normalizedEmail);

        await client.SendMailAsync(message);
    }

    public bool VerifyOtp(string email, string purpose, string code, bool consume = true)
    {
        var storeKey = $"{purpose.Trim().ToLowerInvariant()}:{email.Trim().ToLowerInvariant()}";
        if (!_otpStore.TryGetValue(storeKey, out var entry))
            return false;

        if (DateTimeOffset.UtcNow > entry.ExpiresAt)
        {
            _otpStore.TryRemove(storeKey, out _);
            return false;
        }

        if (!string.Equals(entry.Code, code.Trim(), StringComparison.Ordinal))
            return false;

        if (consume)
            _otpStore.TryRemove(storeKey, out _);

        return true;
    }
}