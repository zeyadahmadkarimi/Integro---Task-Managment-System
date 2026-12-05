using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Data;
using TaskPortal.Api.Models;

namespace TaskPortal.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PasswordHasher<AppUser> _passwordHasher = new();

    public AuthController(AppDbContext db)
    {
        _db = db;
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

        AppUser? user;
        if (identifier.Contains('@'))
        {
            var normalizedEmail = identifier.ToLowerInvariant();
            user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
        }
        else
        {
            var digits = new string(identifier.Where(char.IsDigit).ToArray());
            user = await _db.Users.FirstOrDefaultAsync(u => u.Mobile == digits);
        }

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

        AppUser? user;
        if (identifier.Contains('@'))
        {
            var normalizedEmail = identifier.ToLowerInvariant();
            user = await _db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);
        }
        else
        {
            var digits = new string(identifier.Where(char.IsDigit).ToArray());
            user = await _db.Users.FirstOrDefaultAsync(u => u.Mobile == digits);
        }

        if (user == null)
            return NotFound(new { message = "No matching account found for this email/mobile." });

        user.PasswordHash = _passwordHasher.HashPassword(user, newPassword);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Password updated successfully." });
    }
}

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