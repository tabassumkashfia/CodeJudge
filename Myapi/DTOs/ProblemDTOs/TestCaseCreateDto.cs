namespace Myapi.DTOs.ProblemDTOs{
public class TestCaseCreateDto
{
    public string Input { get; set; } = string.Empty;

    public string ExpectedOutput { get; set; } = string.Empty;

    public bool IsSample { get; set; }
}
}