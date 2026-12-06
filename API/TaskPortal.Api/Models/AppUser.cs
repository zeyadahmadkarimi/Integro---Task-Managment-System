using System.ComponentModel.DataAnnotations.Schema;

namespace TaskPortal.Api.Models;

[Table("Users")]
public class AppUser
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string Dob { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string? MiddleName { get; set; }
    public string LastName { get; set; } = string.Empty;
    public string? Bio { get; set; }
    public string PasswordHash { get; set; } = string.Empty;
    public bool ReceiveOffers { get; set; } = true;
    public long CreatedAt { get; set; }
}