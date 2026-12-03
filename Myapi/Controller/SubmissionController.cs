using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.DTOs.ProblemDTOs;
using Myapi.Services;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace Myapi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SubmissionController : ControllerBase
    {
        private readonly DataContext _context;
        private readonly IMapper _mapper;
        private readonly SubmissionService _submissionService;

        public SubmissionController(
            DataContext context,
            IMapper mapper,
            SubmissionService submissionService)
        {
            _context = context;
            _mapper = mapper;
            _submissionService = submissionService;
        }

        // Submit code — reads UserId from JWT
        [HttpPost]
        [Authorize]
        public async Task<IActionResult> Submit([FromBody] SubmitCodeDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdStr == null || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var result = await _submissionService.SubmitAsync(dto, userId);
            return Ok(result);
        }

        // Get ALL submissions (admin)
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAll()
        {
            var submissions = await _context.Submissions
                .Include(s => s.Problem)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            var result = _mapper.Map<List<SubmissionHistoryDto>>(submissions);
            return Ok(result);
        }

        // Get submission by id
        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(int id)
        {
            var submission = await _context.Submissions
                .Include(s => s.Problem)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (submission == null)
                return NotFound("Submission not found");

            var result = _mapper.Map<SubmissionHistoryDto>(submission);
            return Ok(result);
        }

        // Get submissions for a specific problem (current user only)
        [HttpGet("problem/{problemId}")]
        [Authorize]
        public async Task<IActionResult> GetByProblem(int problemId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdStr == null || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var submissions = await _context.Submissions
                .Where(s => s.ProblemId == problemId && s.UserId == userId)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            var result = _mapper.Map<List<SubmissionHistoryDto>>(submissions);
            return Ok(result);
        }

        // Get all submissions by current logged-in user
        [HttpGet("my")]
        [Authorize]
        public async Task<IActionResult> GetMine()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userIdStr == null || !int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var submissions = await _context.Submissions
                .Include(s => s.Problem)
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            var result = _mapper.Map<List<SubmissionHistoryDto>>(submissions);
            return Ok(result);
        }
    }
}