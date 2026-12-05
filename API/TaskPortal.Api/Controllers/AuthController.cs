using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Data;
using TaskPortal.Api.Models;
using TaskPortal.Api.Services;

namespace TaskPortal.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly EmailOtpService _otpService;
    private readonly PasswordHasher<AppUser> _passwordHasher = new();

    public AuthController(AppDbContext db, EmailOtpService otpService)
    {
        _db = db;
        _otpService = otpService;
    }

    [HttpPost("send-otp")]
    public async Task<IActionResult> SendOtp([FromBody] SendOtpRequest request)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim();
        var purpose = (request.Purpose ?? "register").Trim().ToLowerInvariant();

        if (string.IsNullOrWhiteSpace(identifier))
            return BadRequest(new { message = "Email or mobile is required." });

        string targetEmail;

        if (purpose == "register")
        {
            if (!identifier.Contains('@'))
                return BadRequest(new { message = "Please enter a valid email address." });

            targetEmail = identifier.ToLowerInvariant();
            var emailExists = await _db.Users.AnyAsync(u => u.Email == targetEmail);
            if (emailExists)
                return Conflict(new { message = "This email is already registered." });
        }
        else
        {
            var user = await FindUserByIdentifierAsync(identifier);
            if (user == null)
                return NotFound(new { message = "No matching account found for this email/mobile." });

            targetEmail = user.Email;
        }

        try
        {
            await _otpService.SendOtpAsync(targetEmail, purpose);
            return Ok(new { message = "OTP sent to your email address.", email = targetEmail });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = $"Failed to send OTP email: {ex.Message}" });
        }
    }

    [HttpPost("verify-otp")]
    public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpRequest request)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim();
        var purpose = (request.Purpose ?? "register").Trim().ToLowerInvariant();
        var code = (request.Code ?? string.Empty).Trim();

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(code))
            return BadRequest(new { message = "Identifier and OTP code are required." });

        string targetEmail;

        if (purpose == "register")
        {
            targetEmail = identifier.ToLowerInvariant();
        }
        else
        {
            var user = await FindUserByIdentifierAsync(identifier);
            if (user == null)
                return NotFound(new { message = "No matching account found for this email/mobile." });

            targetEmail = user.Email;
        }

        var isValid = _otpService.VerifyOtp(targetEmail, purpose, code, consume: true);
        if (!isValid)
            return BadRequest(new { message = "Invalid or expired OTP. Please try again." });

        return Ok(new { message = "OTP verified successfully." });
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterUserRequest request)
    {
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var mobile = new string((request.Mobile ?? string.Empty).Where(char.IsDigit).ToArray());

        if (string.IsNullOrWhiteSpace(email) || mobile.Length != 10 || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest(new { message = "Email, 10-digit mobile, and password are required." });

        var emailExists = await _db.Users.AnyAsync(u => u.Email == email);
        if (emailExists)
            return Conflict(new { message = "This email is already registered." });

        var mobileExists = await _db.Users.AnyAsync(u => u.Mobile == mobile);
        if (mobileExists)
            return Conflict(new { message = "This mobile number is already registered." });

        var user = new AppUser
        {
            Email = email,
            Mobile = mobile,
            Country = (request.Country ?? "India").Trim(),
            Dob = (request.Dob ?? string.Empty).Trim(),
            FirstName = (request.FirstName ?? string.Empty).Trim(),
            MiddleName = string.IsNullOrWhiteSpace(request.MiddleName) ? null : request.MiddleName.Trim(),
            LastName = (request.LastName ?? string.Empty).Trim(),
            ReceiveOffers = request.ReceiveOffers,
            CreatedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            id = user.Id,
            email = user.Email,
            firstName = user.FirstName,
            lastName = user.LastName
        });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginUserRequest request)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim();
        var password = request.Password ?? string.Empty;

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(password))
            return BadRequest(new { message = "Username and password are required." });

        var user = await FindUserByIdentifierAsync(identifier);
        if (user == null)
            return Unauthorized(new { message = "Invalid credentials. Please check email/mobile and password." });

        var verifyResult = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (verifyResult == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Invalid credentials. Please check email/mobile and password." });

        return Ok(new
        {
            id = user.Id,
            email = user.Email,
            mobile = user.Mobile,
            firstName = user.FirstName,
            lastName = user.LastName
        });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var identifier = (request.Identifier ?? string.Empty).Trim();
        var newPassword = request.NewPassword ?? string.Empty;

        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(newPassword))
            return BadRequest(new { message = "Identifier and new password are required." });

        var user = await FindUserByIdentifierAsync(identifier);
        if (user == null)
            return NotFound(new { message = "No matching account found for this email/mobile." });

        user.PasswordHash = _passwordHasher.HashPassword(user, newPassword);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Password updated successfully." });
    }

    private async Task<AppUser?> FindUserByIdentifierAsync(string identifier)
    {
        if (identifier.Contains('@'))
        {
            var normalizedEmail = identifier.ToLowerInvariant();
            return await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
        }

        var digits = new string(identifier.Where(char.IsDigit).ToArray());
        if (string.IsNullOrEmpty(digits))
            return null;

        return await _db.Users.FirstOrDefaultAsync(u => u.Mobile == digits);
    }
}

public record SendOtpRequest(string Identifier, string Purpose);
public record VerifyOtpRequest(string Identifier, string Purpose, string Code);

public record RegisterUserRequest(
    string Email,
    string Mobile,
    string Country,
    string Dob,
    string FirstName,
    string? MiddleName,
    string LastName,
    string Password,
    bool ReceiveOffers
);

public record LoginUserRequest(string Identifier, string Password);
public record ResetPasswordRequest(string Identifier, string NewPassword);