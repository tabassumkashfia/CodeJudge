namespace Myapi.DTOs.ProblemDTOs
{
public class ProblemListDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Difficulty { get; set; } = "Easy";
}}