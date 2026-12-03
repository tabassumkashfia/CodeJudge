namespace Myapi.DTOs.ProblemDTOs
{
    public class CreateProblemDto
    {
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string Statement { get; set; } = string.Empty;
        public string Difficulty { get; set; } = string.Empty;
        public string Constraints { get; set; } = string.Empty;

        public List<int> TopicIds { get; set; } = new();
    }
}