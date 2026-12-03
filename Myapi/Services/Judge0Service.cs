using System.Text.Json;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.DTOs.CodeDTOs;
using Myapi.DTOs.SubmissionDTOs;
using Myapi.Interface;
using Myapi.Models;

namespace Myapi.Services
{
    public class Judge0Service : IJudge0Service
    {
        private readonly HttpClient _httpClient;
        private readonly DataContext _context;

        public Judge0Service(HttpClient httpClient, DataContext context)
        {
            _httpClient = httpClient;
            _context = context;
        }

        // RUN CODE (single input)
        public async Task<Judge0ResponseDto> RunCodeAsync(
            string sourceCode,
            int languageId,
            string input)
        {
            var payload = new
            {
                source_code = sourceCode,
                language_id = languageId,
                stdin = input
            };

            var response = await _httpClient.PostAsJsonAsync(
                "https://ce.judge0.com/submissions?wait=true",
                payload
            );

            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();

            var result = JsonSerializer.Deserialize<Judge0ResponseDto>(
                json,
                new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

            return result!;
        }

        // SUBMIT CODE (runs against all testcases)
        public async Task<SubmitResultDto> SubmitCodeAsync(
            string sourceCode,
            int languageId,
            int problemId,
            int userId)
        {
            var testcases = await _context.TestCases
                .Where(t => t.ProblemId == problemId)
                .ToListAsync();

            int passed = 0;
            int total = testcases.Count;

            foreach (var tc in testcases)
            {
                var result = await RunCodeAsync(
                    sourceCode,
                    languageId,
                    tc.Input
                );

                var actualOutput = Normalize(result?.Stdout);
                var expectedOutput = Normalize(tc.ExpectedOutput);

                if (actualOutput == expectedOutput)
                {
                    passed++;
                }
            }

            var verdict = passed == total
                ? "Accepted"
                : "Wrong Answer";

            // Save submission
            var submission = new Submission
{
    UserId      = userId,
    ProblemId   = problemId,
    Code        = sourceCode,
    Language    = languageId.ToString(),
    Status      = verdict,
    Verdict     = verdict,
    PassedTests = passed,
    TotalTests  = total,
    CreatedAt   = DateTime.UtcNow
};

            _context.Submissions.Add(submission);
            await _context.SaveChangesAsync();

            return new SubmitResultDto
            {
                Passed = passed,
                Total = total,
                Verdict = verdict
            };
        }

        // Helper method to normalize outputs
        private string Normalize(string? input)
        {
            return input?.Trim().Replace("\r", "") ?? "";
        }
    }
}