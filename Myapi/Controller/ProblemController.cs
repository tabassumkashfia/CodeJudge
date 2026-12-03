using Myapi.Data;
using Microsoft.AspNetCore.Mvc;
using Myapi.Models;
using Microsoft.EntityFrameworkCore;
using Myapi.DTOs.ProblemDTOs;
using Myapi.Services;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
[ApiController]
[Route("api/problems")]
public class ProblemController : ControllerBase
{
    private readonly DataContext _context;
    private readonly IMapper _mapper;
    public ProblemController(DataContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }
[HttpPost]
public async Task<IActionResult> Create(CreateProblemDto dto)
{
    var problem = new Problem
    {
        Title = dto.Title,
        Slug = dto.Slug,
        Statement = dto.Statement,
        Difficulty = dto.Difficulty,
        Constraints = dto.Constraints
    };

    _context.Problems.Add(problem);
    await _context.SaveChangesAsync();

    foreach (var topicId in dto.TopicIds)
    {
        _context.TopicProblems.Add(new TopicProblem
        {
            TopicId = topicId,
            ProblemId = problem.Id
        });
    }

    await _context.SaveChangesAsync();

    var result = _mapper.Map<ProblemListDto>(problem);
return Ok(result);
}

    [HttpGet]
public async Task<IActionResult> GetAll()
{
   var problems = await _context.Problems
    .Include(p => p.TopicProblems)
        .ThenInclude(tp => tp.Topic)
    .ToListAsync();

var result = _mapper.Map<List<ProblemListDto>>(problems);

return Ok(result);
}
       [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(string slug)
    {
        var problem = await _context.Problems
            .Include(p => p.TopicProblems)
                .ThenInclude(tp => tp.Topic)
            .Include(p => p.TestCases)
            .FirstOrDefaultAsync(p => p.Slug == slug);

        if (problem == null)
            return NotFound();

        var result = _mapper.Map<ProblemDetailDto>(problem);

        return Ok(result);
    }
    // Mark problem as solved
 [HttpPost("{id}/solve")]
    [Authorize]
    public async Task<IActionResult> MarkAsSolved(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (userId == null)
            return Unauthorized();

        var existing = await _context.UserProblems
            .FirstOrDefaultAsync(x => x.UserId == userId && x.ProblemId == id);

        if (existing == null)
        {
            _context.UserProblems.Add(new UserProblem
            {
                UserId = userId,
                ProblemId = id,
                IsSolved = true,
                SolvedAt = DateTime.UtcNow
            });
        }
        else
        {
            existing.IsSolved = true;
            existing.SolvedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = "Problem marked as solved" });
    }

    // -----------------------------
    // GET SOLVED (JWT VERSION)
    // -----------------------------
    [HttpGet("solved")]
    [Authorize]
    public async Task<IActionResult> GetSolvedProblems()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (userId == null)
            return Unauthorized();

        var solved = await _context.UserProblems
            .Where(x => x.UserId == userId && x.IsSolved)
            .Select(x => x.ProblemId)
            .ToListAsync();

        return Ok(solved);
    }
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var problem = await _context.Problems
            .Include(p => p.TopicProblems)
            .Include(p => p.TestCases.Where(tc => tc.IsSample))
            .FirstOrDefaultAsync(p => p.Id == id);

        if (problem == null)
            return NotFound(new { message = "Problem not found" });

        _context.TopicProblems.RemoveRange(problem.TopicProblems);
        _context.TestCases.RemoveRange(problem.TestCases);
        _context.Problems.Remove(problem);
        var hints = await _context.Hints
    .Where(h => h.ProblemId == id)
    .ToListAsync();

_context.Hints.RemoveRange(hints);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Problem deleted successfully" });
    }
}