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

    [HttpPost("check-contact")]
    public async Task<IActionResult> CheckRegisterContact([FromBody] CheckContactRequest request)
    {
        var email = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var mobile = new string((request.Mobile ?? string.Empty).Where(char.IsDigit).ToArray());

        if (string.IsNullOrWhiteSpace(email) || mobile.Length != 10)
            return BadRequest(new { message = "Please enter a valid email and 10-digit mobile number." });

        var emailExists = await _db.Users.AnyAsync(u => u.Email == email);
        if (emailExists)
            return Conflict(new { message = "This email is already registered." });

        var mobileExists = await _db.Users.AnyAsync(u => u.Mobile == mobile);
        if (mobileExists)
            return Conflict(new { message = "This mobile number is already registered." });

        return Ok(new { available = true });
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
            Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim(),
            ReceiveOffers = request.ReceiveOffers,
            CreatedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(BuildProfileResponse(user));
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

        return Ok(BuildProfileResponse(user));
    }

    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile([FromQuery] int? id, [FromQuery] string? email)
    {
        AppUser? user = null;

        if (id.HasValue && id.Value > 0)
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id.Value);
        }
        else if (!string.IsNullOrWhiteSpace(email))
        {
            user = await FindUserByIdentifierAsync(email.Trim());
        }
        else
        {
            user = await _db.Users.OrderByDescending(u => u.Id).FirstOrDefaultAsync();
        }

        if (user == null)
            return NotFound(new { message = "User profile not found." });

        return Ok(BuildProfileResponse(user));
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        AppUser? user = null;

        if (request.Id.HasValue && request.Id.Value > 0)
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.Id.Value);
        }
        else if (!string.IsNullOrWhiteSpace(request.Email))
        {
            user = await FindUserByIdentifierAsync(request.Email.Trim());
        }

        if (user == null)
            return NotFound(new { message = "User account not found." });

        var firstName = (request.FirstName ?? string.Empty).Trim();
        var lastName = (request.LastName ?? string.Empty).Trim();
        var country = (request.Country ?? string.Empty).Trim();

        if (string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(lastName) || string.IsNullOrWhiteSpace(country))
            return BadRequest(new { message = "First name, last name, and country are required." });

        var dobValue = (request.Dob ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(dobValue) &&
            !string.IsNullOrWhiteSpace(request.DobDay) &&
            !string.IsNullOrWhiteSpace(request.DobMonth) &&
            !string.IsNullOrWhiteSpace(request.DobYear))
        {
            var dayPadded = request.DobDay.Trim().PadLeft(2, '0');
            var monthPadded = request.DobMonth.Trim().PadLeft(2, '0');
            dobValue = $"{dayPadded}-{monthPadded}-{request.DobYear.Trim()}";
        }

        user.FirstName = firstName;
        user.MiddleName = string.IsNullOrWhiteSpace(request.MiddleName) ? null : request.MiddleName.Trim();
        user.LastName = lastName;
        user.Country = country;
        user.Dob = dobValue;
        user.Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();

        if (request.ReceiveOffers.HasValue)
        {
            user.ReceiveOffers = request.ReceiveOffers.Value;
        }

        await _db.SaveChangesAsync();

        return Ok(BuildProfileResponse(user));
    }

    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        AppUser? user = null;

        if (request.Id.HasValue && request.Id.Value > 0)
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.Id.Value);
        }
        else if (!string.IsNullOrWhiteSpace(request.Email))
        {
            user = await FindUserByIdentifierAsync(request.Email.Trim());
        }

        if (user == null)
            return NotFound(new { message = "User account not found." });

        if (string.IsNullOrWhiteSpace(request.CurrentPassword) || string.IsNullOrWhiteSpace(request.NewPassword))
            return BadRequest(new { message = "Current password and new password are required." });

        var verifyCurrent = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);
        if (verifyCurrent == PasswordVerificationResult.Failed)
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Password updated successfully." });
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

    private object BuildProfileResponse(AppUser user)
    {
        var memberSinceDate = user.CreatedAt > 0
            ? DateTimeOffset.FromUnixTimeSeconds(user.CreatedAt).ToLocalTime().ToString("dd-MM-yyyy")
            : string.Empty;

        return new
        {
            id = user.Id,
            email = user.Email,
            mobile = user.Mobile,
            country = user.Country,
            dob = user.Dob,
            firstName = user.FirstName,
            middleName = user.MiddleName ?? string.Empty,
            lastName = user.LastName,
            bio = user.Bio ?? string.Empty,
            receiveOffers = user.ReceiveOffers,
            memberSince = memberSinceDate,
            createdAt = user.CreatedAt
        };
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

public record CheckContactRequest(string Email, string Mobile);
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
    string? Bio,
    string Password,
    bool ReceiveOffers
);

public record LoginUserRequest(string Identifier, string Password);

public record UpdateProfileRequest(
    int? Id,
    string? Email,
    string FirstName,
    string? MiddleName,
    string LastName,
    string Country,
    string? Dob,
    string? DobDay,
    string? DobMonth,
    string? DobYear,
    string? Bio,
    bool? ReceiveOffers
);

public record ChangePasswordRequest(
    int? Id,
    string? Email,
    string CurrentPassword,
    string NewPassword
);

public record ResetPasswordRequest(string Identifier, string NewPassword);