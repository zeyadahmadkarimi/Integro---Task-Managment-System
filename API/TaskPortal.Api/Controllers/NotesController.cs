using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Data;
using TaskPortal.Api.Models;

namespace TaskPortal.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotesController : ControllerBase
{
    private readonly AppDbContext _db;

    public NotesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<QuickNote>>> GetNotes([FromQuery] int userId)
    {
        if (userId <= 0)
            return BadRequest("Valid userId is required.");

        var notes = await _db.QuickNotes
            .AsNoTracking()
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.Id)
            .ToListAsync();

        return Ok(notes);
    }

    [HttpPost]
    public async Task<ActionResult<QuickNote>> CreateNote([FromBody] CreateNoteRequest request)
    {
        if (request.UserId <= 0)
            return BadRequest("Valid userId is required.");

        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Note content is required.");

        var note = new QuickNote
        {
            UserId = request.UserId,
            Content = request.Content.Trim(),
            CreatedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
        };

        _db.QuickNotes.Add(note);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetNotes), new { id = note.Id, userId = note.UserId }, note);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteNote(int id, [FromQuery] int userId)
    {
        if (userId <= 0)
            return BadRequest("Valid userId is required.");

        var note = await _db.QuickNotes
            .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);

        if (note == null)
            return NotFound();

        _db.QuickNotes.Remove(note);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateNoteRequest(int UserId, string Content);