namespace Myapi.DTOs.ProblemDTOs
{
public class SubmissionHistoryDto
{
    public int SubmissionId { get; set; }
    public int UserId { get; set; }
    public string Status { get; set; } = string.Empty; 
    // Accepted / Wrong Answer / Runtime Error / Pending

    public string? Output { get; set; }

    public int ProblemId { get; set; }
    public string? Language { get; set; }
public DateTime SubmittedAt { get; set; }
public int PassedCount { get; set; }
public int TotalCount { get; set; }
}}