namespace TaskPortal.Api.Models;

public class QuickNote
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Content { get; set; } = string.Empty;
    public long CreatedAt { get; set; }
}

public record CreateQuickNoteRequest(int UserId, string Content);