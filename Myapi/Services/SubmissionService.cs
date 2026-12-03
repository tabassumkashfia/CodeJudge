using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.DTOs.ProblemDTOs;
using Myapi.DTOs.SubmissionDTOs;
using Myapi.Interface;
using Myapi.Models;

public class SubmissionService
{
    private readonly DataContext _context;
    private readonly IJudge0Service _judge0;
    private readonly IMapper _mapper;

    public SubmissionService(
        DataContext context,
        IJudge0Service judge0,
        IMapper mapper)
    {
        _context = context;
        _judge0 = judge0;
        _mapper = mapper;
    }

    
    public async Task<SubmissionResultDto> SubmitAsync(SubmitCodeDto dto, int userId)
    {
        // 1. Get problem with test cases
        var problem = await _context.Problems
            .Include(p => p.TestCases)
            .FirstOrDefaultAsync(p => p.Id == dto.ProblemId);

        if (problem == null)
            throw new Exception("Problem not found");

        int passed = 0;
        int total  = problem.TestCases.Count;

        // 2. Run against each test case
        foreach (var test in problem.TestCases)
        {
            var response = await _judge0.RunCodeAsync(
                dto.Code,
                dto.LanguageId,
                test.Input
            );

            var output   = response.Stdout?.Trim();
            var expected = test.ExpectedOutput.Trim();

            if (output == expected)
                passed++;
            else
                break;
        }

        // 3. Determine verdict
        string verdict = (passed == total && total > 0) ? "Accepted" : "Wrong Answer";

        // 4. Save submission
        var submission = new Submission
        {
            UserId     = userId,   // ← CHANGE: now saved
            ProblemId  = dto.ProblemId,
            Code       = dto.Code,
            Language   = dto.LanguageId.ToString(),
            PassedTests = passed,
            TotalTests  = total,
            Verdict     = verdict,
            Status      = verdict,
            CreatedAt   = DateTime.UtcNow
        };

        _context.Submissions.Add(submission);
        await _context.SaveChangesAsync();

        // 5. Return result
        return _mapper.Map<SubmissionResultDto>(submission);
    }
}