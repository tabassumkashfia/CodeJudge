using Myapi.Models;
public class Submission
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Code { get; set; } = string.Empty;

    public string Language { get; set; } = "csharp";

    public string Status { get; set; } = "Pending"; // Pending, Accepted, Wrong Answer

    public string? Output { get; set; }

    public int ProblemId { get; set; }
    
    public string? Verdict { get; set; }
    public int PassedTests { get; set; }
    public int TotalTests { get; set; }
    public Problem? Problem { get; set; } 
   
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}