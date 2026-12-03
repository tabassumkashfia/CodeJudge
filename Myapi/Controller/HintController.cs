using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.Models;
using Myapi.DTOs.CodeDTOs;

namespace Myapi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HintController : ControllerBase
    {
        private readonly DataContext _context;

        public HintController(DataContext context)
        {
            _context = context;
        }

        // GET hint for a problem
        [HttpGet("problem/{problemId}")]
        public async Task<IActionResult> GetHint(int problemId)
        {
            var hint = await _context.Hints
                .FirstOrDefaultAsync(h => h.ProblemId == problemId);

            if (hint == null)
                return NotFound("Hint not found");

            return Ok(new HintDto
            {
                Content = hint.Content
            });
        }

        // CREATE hint (separate from problem)
        [HttpPost]
        public async Task<IActionResult> CreateHint([FromBody] CreateHintDto request)
        {
            var problemExists = await _context.Problems
                .AnyAsync(p => p.Id == request.ProblemId);

            if (!problemExists)
                return NotFound("Problem not found");

            var existingHint = await _context.Hints
                .FirstOrDefaultAsync(h => h.ProblemId == request.ProblemId);

            if (existingHint != null)
                return BadRequest("Hint already exists for this problem");

            var hint = new Hint
            {
                ProblemId = request.ProblemId,
                Content = request.Content
            };

            _context.Hints.Add(hint);
            await _context.SaveChangesAsync();

            return Ok("Hint created successfully");
        }
    }
}