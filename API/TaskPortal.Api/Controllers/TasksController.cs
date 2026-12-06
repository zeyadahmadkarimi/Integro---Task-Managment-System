using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Data;
using TaskPortal.Api.Models;

namespace TaskPortal.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TasksController : ControllerBase
{
    private readonly AppDbContext _db;

    public TasksController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskItem>>> GetTasks(
        [FromQuery] int userId,
        [FromQuery] string? fromDate = null,
        [FromQuery] string? toDate = null,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null,
        [FromQuery] string? sortBy = null)
    {
        if (userId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        DateOnly? from = ParseDate(fromDate);
        DateOnly? to = ParseDate(toDate);

        if (from.HasValue && to.HasValue && from.Value > to.Value)
        {
            return Ok(Array.Empty<TaskItem>());
        }

        IQueryable<TaskItem> query = _db.Tasks
            .AsNoTracking()
            .Where(item => item.UserId == userId);

        if (!string.IsNullOrWhiteSpace(status) &&
            !status.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            if (!Enum.TryParse<TaskStatusType>(status, true, out var parsedStatus))
            {
                return BadRequest("Invalid status filter.");
            }

            query = query.Where(item => item.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            query = query.Where(item =>
                item.Title.ToLower().Contains(term) ||
                item.Description.ToLower().Contains(term));
        }

        var items = await query.ToListAsync();

        items = items.Where(item =>
        {
            DateOnly? itemDate = ParseDate(item.DueDate);
            if (from.HasValue && itemDate.HasValue && itemDate.Value < from.Value)
                return false;
            if (to.HasValue && itemDate.HasValue && itemDate.Value > to.Value)
                return false;
            return true;
        }).ToList();

        items = (sortBy ?? string.Empty).ToLowerInvariant() switch
        {
            "title" => items.OrderBy(item => item.Title).ToList(),
            "duedate" => items.OrderBy(item => string.IsNullOrWhiteSpace(item.DueDate) ? "9999-12-31" : item.DueDate).ToList(),
            "oldest" => items.OrderBy(item => item.CreatedAt).ToList(),
            _ => items.OrderByDescending(item => item.CreatedAt).ToList()
        };

        return Ok(items);
    }

    [HttpGet("completed")]
    public async Task<ActionResult<IEnumerable<TaskItem>>> GetCompletedTasks(
        [FromQuery] int userId,
        [FromQuery] string? search = null,
        [FromQuery] string sortBy = "recent")
    {
        if (userId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        IQueryable<TaskItem> query = _db.Tasks
            .AsNoTracking()
            .Where(item => item.UserId == userId && item.Status == TaskStatusType.Completed);

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            query = query.Where(item =>
                item.Title.ToLower().Contains(term) ||
                item.Description.ToLower().Contains(term));
        }

        query = sortBy.ToLowerInvariant() switch
        {
            "title" => query.OrderBy(item => item.Title),
            "oldest" => query.OrderBy(item => item.CreatedAt),
            _ => query.OrderByDescending(item => item.CreatedAt)
        };

        return Ok(await query.ToListAsync());
    }

    [HttpPost]
    public async Task<ActionResult<TaskItem>> CreateTask([FromBody] CreateTaskRequest request)
    {
        if (request.UserId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        string cleanTitle = (request.Title ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanTitle))
        {
            return BadRequest("Task title is required.");
        }

        TaskStatusType parsedStatus = TaskStatusType.Pending;
        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !Enum.TryParse<TaskStatusType>(request.Status, true, out parsedStatus))
        {
            return BadRequest("Invalid task status.");
        }

        string todayIso = DateOnly.FromDateTime(DateTime.Now).ToString("yyyy-MM-dd");

        var newTask = new TaskItem
        {
            UserId = request.UserId,
            Title = cleanTitle,
            Description = (request.Description ?? string.Empty).Trim(),
            AssignedDate = string.IsNullOrWhiteSpace(request.AssignedDate) ? todayIso : request.AssignedDate.Trim(),
            DueDate = (request.DueDate ?? string.Empty).Trim(),
            Status = parsedStatus,
            CreatedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds(),
            CompletedDate = parsedStatus == TaskStatusType.Completed ? todayIso : string.Empty
        };

        _db.Tasks.Add(newTask);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetTaskById), new { id = newTask.Id, userId = newTask.UserId }, newTask);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TaskItem>> GetTaskById(int id, [FromQuery] int userId)
    {
        if (userId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        var task = await _db.Tasks
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == id && item.UserId == userId);

        return task is null ? NotFound() : Ok(task);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TaskItem>> UpdateTask(int id, [FromBody] UpdateTaskRequest request)
    {
        if (request.UserId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        string cleanTitle = (request.Title ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanTitle))
        {
            return BadRequest("Task title is required.");
        }

        TaskStatusType parsedStatus = TaskStatusType.Pending;
        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !Enum.TryParse<TaskStatusType>(request.Status, true, out parsedStatus))
        {
            return BadRequest("Invalid task status.");
        }

        var existing = await _db.Tasks
            .FirstOrDefaultAsync(item => item.Id == id && item.UserId == request.UserId);

        if (existing is null)
        {
            return NotFound();
        }

        string todayIso = DateOnly.FromDateTime(DateTime.Now).ToString("yyyy-MM-dd");

        existing.Title = cleanTitle;
        existing.Description = (request.Description ?? string.Empty).Trim();
        if (!string.IsNullOrWhiteSpace(request.AssignedDate))
        {
            existing.AssignedDate = request.AssignedDate.Trim();
        }
        existing.DueDate = (request.DueDate ?? string.Empty).Trim();
        existing.Status = parsedStatus;

        if (parsedStatus == TaskStatusType.Completed && string.IsNullOrWhiteSpace(existing.CompletedDate))
        {
            existing.CompletedDate = todayIso;
        }
        else if (parsedStatus != TaskStatusType.Completed)
        {
            existing.CompletedDate = string.Empty;
        }

        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<TaskItem>> UpdateSingleStatus(int id, [FromBody] UpdateSingleStatusRequest request)
    {
        if (request.UserId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        if (!Enum.TryParse<TaskStatusType>(request.Status, true, out var nextStatus))
        {
            return BadRequest("Invalid status.");
        }

        var existing = await _db.Tasks
            .FirstOrDefaultAsync(item => item.Id == id && item.UserId == request.UserId);

        if (existing is null)
        {
            return NotFound();
        }

        string todayIso = DateOnly.FromDateTime(DateTime.Now).ToString("yyyy-MM-dd");

        existing.Status = nextStatus;
        if (nextStatus == TaskStatusType.Completed && string.IsNullOrWhiteSpace(existing.CompletedDate))
        {
            existing.CompletedDate = todayIso;
        }
        else if (nextStatus != TaskStatusType.Completed)
        {
            existing.CompletedDate = string.Empty;
        }

        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpPatch("bulk-status")]
    public async Task<IActionResult> UpdateBulkStatus([FromBody] BulkStatusRequest request)
    {
        if (request.UserId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        if (request.TaskIds is null || request.TaskIds.Count == 0)
        {
            return BadRequest("No task IDs provided.");
        }

        if (!Enum.TryParse<TaskStatusType>(request.Status, true, out var nextStatus))
        {
            return BadRequest("Invalid status.");
        }

        string todayIso = DateOnly.FromDateTime(DateTime.Now).ToString("yyyy-MM-dd");
        var idSet = request.TaskIds.ToHashSet();

        var matchingTasks = await _db.Tasks
            .Where(item => item.UserId == request.UserId && idSet.Contains(item.Id))
            .ToListAsync();

        foreach (var task in matchingTasks)
        {
            task.Status = nextStatus;
            if (nextStatus == TaskStatusType.Completed && string.IsNullOrWhiteSpace(task.CompletedDate))
            {
                task.CompletedDate = todayIso;
            }
            else if (nextStatus != TaskStatusType.Completed)
            {
                task.CompletedDate = string.Empty;
            }
        }

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDeleteTasks([FromBody] BulkDeleteRequest request)
    {
        if (request.UserId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        if (request.TaskIds is null || request.TaskIds.Count == 0)
        {
            return BadRequest("No task IDs provided.");
        }

        var idSet = request.TaskIds.ToHashSet();

        var matchingTasks = await _db.Tasks
            .Where(item => item.UserId == request.UserId && idSet.Contains(item.Id))
            .ToListAsync();

        _db.Tasks.RemoveRange(matchingTasks);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteTask(int id, [FromQuery] int userId)
    {
        if (userId <= 0)
        {
            return BadRequest("Valid userId is required.");
        }

        var existing = await _db.Tasks
            .FirstOrDefaultAsync(item => item.Id == id && item.UserId == userId);

        if (existing is null)
        {
            return NotFound();
        }

        _db.Tasks.Remove(existing);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private static DateOnly? ParseDate(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        string trimmed = raw.Trim();
        if (DateOnly.TryParseExact(trimmed, "yyyy-MM-dd", out var isoDate))
        {
            return isoDate;
        }
        if (DateOnly.TryParseExact(trimmed, "dd-MM-yyyy", out var dmyDate))
        {
            return dmyDate;
        }

        return null;
    }
}