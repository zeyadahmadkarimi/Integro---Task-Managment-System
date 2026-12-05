using System.Collections.Concurrent;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace TaskPortal.Api.Services;

public class EmailOtpService
{
    private record OtpEntry(string Code, DateTimeOffset ExpiresAt);

    private static readonly ConcurrentDictionary<string, OtpEntry> _otpStore = new();
    private static readonly HttpClient _httpClient = new() { Timeout = TimeSpan.FromSeconds(15) };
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

        var apiKey = _config["BREVO_API_KEY"];
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("BREVO_API_KEY is not configured.");

        var senderEmail = _config["SMTP_USER"] ?? "integro.support@gmail.com";
        var fromName = _config["SMTP_FROM_NAME"] ?? "Integro";

        var isRegister = string.Equals(purpose, "register", StringComparison.OrdinalIgnoreCase);
        var subject = isRegister
            ? "Integro - Verify Your Email Address"
            : "Integro - Password Reset OTP";

        var actionText = isRegister ? "account registration" : "password reset";

        var htmlBody = $@"
            <div style='font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;'>
                <h2 style='color: #1d4ed8; margin-bottom: 8px;'>Integro Verification Code</h2>
                <p style='color: #374151; font-size: 14px;'>Use the 6-digit OTP below to complete your {actionText}:</p>
                <div style='font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827; background: #f3f4f6; padding: 12px 16px; text-align: center; border-radius: 6px; margin: 16px 0;'>
                    {otp}
                </div>
                <p style='color: #6b7280; font-size: 12px;'>This code is valid for 5 minutes. Do not share it with anyone.</p>
            </div>";

        var payload = new
        {
            sender = new { name = fromName, email = senderEmail },
            to = new[] { new { email = normalizedEmail } },
            subject,
            htmlContent = htmlBody
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email");
        request.Headers.Add("api-key", apiKey.Trim());
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

        using var response = await _httpClient.SendAsync(request);
        if (!response.IsSuccessStatusCode)
        {
            var errBody = await response.Content.ReadAsStringAsync();
            throw new InvalidOperationException($"Brevo API error ({(int)response.StatusCode}): {errBody}");
        }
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