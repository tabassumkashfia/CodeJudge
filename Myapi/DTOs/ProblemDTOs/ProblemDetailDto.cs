namespace Myapi.DTOs.ProblemDTOs
{
public class ProblemDetailDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Statement { get; set; } = string.Empty;

    public string Difficulty { get; set; } = "Easy";

    public List<string> Topics { get; set; } = new();

    public string? Constraints { get; set; }

    public string? Hint { get; set; }

    public List<TestCaseResponseDto> TestCases { get; set; } = new();
}}