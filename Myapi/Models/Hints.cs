namespace Myapi.Models
{
    public class Hint
{
    public int Id { get; set; }

    public int ProblemId { get; set; }
    public Problem Problem { get; set; }

    public string Content { get; set; }
}
}