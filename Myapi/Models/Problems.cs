using System.Security.Cryptography.X509Certificates;
using Myapi.Models;

public class Problem
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Statement { get; set; } = string.Empty;

     public string Slug { get; set; } = string.Empty;
    public string Difficulty { get; set; } = "Easy";

    // Many-to-many (Topics)
    public ICollection<TopicProblem> TopicProblems { get; set; }
        = new List<TopicProblem>();

    
    public ICollection<TestCase> TestCases { get; set; }
        = new List<TestCase>();
    
    public string? Constraints { get; set; }
}