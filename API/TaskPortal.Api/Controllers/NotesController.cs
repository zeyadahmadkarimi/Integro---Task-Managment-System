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
    public async Task<ActionResult<IEnumerable<QuickNote>>> GetNotes()
    {
        var notes = await _db.QuickNotes
            .OrderByDescending(n => n.Id)
            .ToListAsync();
        return Ok(notes);
    }

    [HttpPost]
    public async Task<ActionResult<QuickNote>> CreateNote([FromBody] CreateNoteRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Note content is required.");

        var note = new QuickNote
        {
            Content = request.Content.Trim(),
            CreatedAt = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
        };

        _db.QuickNotes.Add(note);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetNotes), new { id = note.Id }, note);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteNote(int id)
    {
        var note = await _db.QuickNotes.FindAsync(id);
        if (note == null) return NotFound();

        _db.QuickNotes.Remove(note);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record CreateNoteRequest(string Content);