namespace Myapi.DTOs.ProblemDTOs
{
public class TopicResponseDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int ProblemCount { get; set; }

    public int SolvedCount { get; set; }
}}