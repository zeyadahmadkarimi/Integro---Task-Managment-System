
using System.Text.Json.Serialization;

namespace TaskPortal.Api.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum TaskStatusType
{
    Pending,
    Working,
    Completed
}

public class TaskItem
{
    public int Id { get; set; }
    public int UserId { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public string AssignedDate { get; set; } = string.Empty; // "YYYY-MM-DD"
    public string DueDate { get; set; } = string.Empty;      // "YYYY-MM-DD" or "DD-MM-YYYY"

    public TaskStatusType Status { get; set; } = TaskStatusType.Pending;

    public long CreatedAt { get; set; }
    public string CompletedDate { get; set; } = string.Empty;

    // Trash / Recovery
    public bool IsDeleted { get; set; } = false;
    public long? DeletedAt { get; set; }
}

public record CreateTaskRequest(
    int UserId,
    string Title,
    string? Description,
    string? AssignedDate,
    string? DueDate,
    string? Status
);

public record UpdateTaskRequest(
    int UserId,
    string Title,
    string? Description,
    string? AssignedDate,
    string? DueDate,
    string? Status
);

public record UpdateSingleStatusRequest(int UserId, string Status);

public record BulkStatusRequest(int UserId, List<int> TaskIds, string Status);

public record BulkDeleteRequest(int UserId, List<int> TaskIds);
