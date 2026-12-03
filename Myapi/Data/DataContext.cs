namespace Myapi.Data;
using Microsoft.EntityFrameworkCore;
using Myapi.Models;

public class DataContext : DbContext
{
    public DataContext(DbContextOptions<DataContext> options) : base(options)
    {
    }

    public DbSet<User> Users { get; set; }
    public DbSet<Role> Roles { get; set; }
    
    public DbSet<UserRole> UserRoles { get; set; }
     public DbSet<Topic> Topics { get; set; }
    public DbSet<Problem> Problems { get; set; }
    public DbSet<TopicProblem> TopicProblems { get; set; }

    public DbSet<TestCase> TestCases { get; set; }
    public DbSet<Submission> Submissions { get; set; }
    public DbSet<UserProblem> UserProblems { get; set; }
    public DbSet<Hint> Hints { get; set; }
     protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<UserRole>()
            .HasKey(ur => new { ur.UserId, ur.RoleId });
        modelBuilder.Entity<UserRole>()
            .HasOne(ur => ur.User)  
            .WithMany(u => u.UserRoles)
            .HasForeignKey(my => my.UserId);
        modelBuilder.Entity<UserRole>()
            .HasOne(ur => ur.Role)
            .WithMany(r => r.UserRoles)
            .HasForeignKey(my => my.RoleId);
            modelBuilder.Entity<TopicProblem>()
    .HasKey(tp => new { tp.TopicId, tp.ProblemId });

modelBuilder.Entity<TopicProblem>()
    .HasOne(tp => tp.Topic)
    .WithMany(t => t.TopicProblems)
    .HasForeignKey(tp => tp.TopicId);

modelBuilder.Entity<TopicProblem>()
    .HasOne(tp => tp.Problem)
    .WithMany(p => p.TopicProblems)
    .HasForeignKey(tp => tp.ProblemId);

    modelBuilder.Entity<TestCase>()
    .HasOne(tc => tc.Problem)
    .WithMany(p => p.TestCases)
    .HasForeignKey(tc => tc.ProblemId);
    }
}