using Myapi.Models;
public class Topic
{
    public int Id { get; set; }
    
    public string Name { get; set; } = string.Empty;
    
    public string? Description { get; set; }

    // Navigation property (many-to-many)
    public ICollection<TopicProblem> TopicProblems { get; set; }
        = new List<TopicProblem>();
}