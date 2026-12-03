namespace Myapi.DTOs.SubmissionDTOs
{
     public class SubmitResultDto
    {
        public int Passed { get; set; }
        public int Total { get; set; }
        public string? Verdict { get; set; }
    }
}