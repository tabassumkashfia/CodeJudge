using Myapi.Models;
public class TopicProblem
{
    public int TopicId { get; set; }
    public Topic Topic { get; set; } = null!;

    public int ProblemId { get; set; }
    public Problem Problem { get; set; } = null!;
}