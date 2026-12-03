using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.Models;
using Myapi.DTOs.ProblemDTOs;
using AutoMapper;

[ApiController]
[Route("api/problems/{problemId}/testcases")]
public class TestCaseController : ControllerBase
{
    private readonly DataContext _context;
    private readonly IMapper _mapper;

    public TestCaseController(DataContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    [HttpPost]
    public async Task<IActionResult> Create(int problemId, TestCaseCreateDto dto)
    {
        var problemExists = await _context.Problems
            .AnyAsync(p => p.Id == problemId);

        if (!problemExists)
            return NotFound("Problem not found");

        var testCase = _mapper.Map<TestCase>(dto);
        testCase.ProblemId = problemId;

        _context.TestCases.Add(testCase);
        await _context.SaveChangesAsync();

        return Ok(testCase);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int problemId)
    {
        var testCases = await _context.TestCases
            .Where(tc => tc.ProblemId == problemId)
            .ToListAsync();

        var result = _mapper.Map<List<TestCaseResponseDto>>(testCases);
        return Ok(result);
    }
}

