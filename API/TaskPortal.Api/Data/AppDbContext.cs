using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Models;

namespace TaskPortal.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<QuickNote> QuickNotes => Set<QuickNote>();
    public DbSet<AppUser> Users => Set<AppUser>();
}