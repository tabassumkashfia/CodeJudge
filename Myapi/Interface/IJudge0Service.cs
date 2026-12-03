using Myapi.DTOs.SubmissionDTOs;

namespace Myapi.Interface
{
public interface IJudge0Service
{
    Task<Judge0ResponseDto> RunCodeAsync(
        string sourceCode,
        int languageId,
        string input);
         
         Task<SubmitResultDto> SubmitCodeAsync(
    string sourceCode,
    int languageId,
    int problemId,
    int userId);
}
}