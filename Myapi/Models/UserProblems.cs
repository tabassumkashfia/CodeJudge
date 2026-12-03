namespace Myapi.Models
{
    public class UserProblem
{
    public int Id { get; set; }

    public string UserId { get; set; } = string.Empty;

    public int ProblemId { get; set; }

    public bool IsSolved { get; set; }

    public DateTime? SolvedAt { get; set; }

    // navigation
    public Problem Problem { get; set; } = null!;
}
}