using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.Models;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;

namespace Myapi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly DataContext _context;
        private readonly IMapper _mapper;

        public UserController(DataContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        // GET: api/user
        // Get all users (admin only)
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAll()
        {
            var users = await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Select(u => new
                {
                    userId    = u.UserId,
                    userName  = u.UserName,
                    userEmail = u.UserEmail,
                    roles     = u.UserRoles
                                 .Select(ur => ur.Role!.Rolename)
                                 .ToList()
                })
                .ToListAsync();

            return Ok(users);
        }

        // GET: api/user/{id}
        // Get a single user by ID
        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(int id)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Where(u => u.UserId == id)
                .Select(u => new
                {
                    userId    = u.UserId,
                    userName  = u.UserName,
                    userEmail = u.UserEmail,
                    roles     = u.UserRoles
                                 .Select(ur => ur.Role!.Rolename)
                                 .ToList()
                })
                .FirstOrDefaultAsync();

            if (user == null)
                return NotFound("User not found");

            return Ok(user);
        }

        // DELETE: api/user/{id}
        // Delete a user and their associated data
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> Delete(int id)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.UserId == id);

            if (user == null)
                return NotFound("User not found");

            // Remove user roles first (FK constraint)
            _context.UserRoles.RemoveRange(user.UserRoles);

            // Remove solved problem records
            var userProblems = await _context.UserProblems
                .Where(up => up.UserId == id.ToString())
                .ToListAsync();
            _context.UserProblems.RemoveRange(userProblems);

            // Remove the user
            _context.Users.Remove(user);

            await _context.SaveChangesAsync();

            return Ok(new { message = $"User '{user.UserName}' deleted successfully" });
        }

        // GET: api/user/{id}/submissions
        // Get all submissions by a specific user
        [HttpGet("{id}/submissions")]
        [Authorize]
        public async Task<IActionResult> GetSubmissions(int id)
        {
            var userExists = await _context.Users.AnyAsync(u => u.UserId == id);
            if (!userExists)
                return NotFound("User not found");

            var submissions = await _context.Submissions
                .Include(s => s.Problem)
                .Where(s => s.ProblemId != 0) // all submissions
                .OrderByDescending(s => s.CreatedAt)
                .Select(s => new
                {
                    submissionId = s.Id,
                    status       = s.Status,
                    language     = s.Language,
                    problemId    = s.ProblemId,
                    problemTitle = s.Problem != null ? s.Problem.Title : "—",
                    passedTests  = s.PassedTests,
                    totalTests   = s.TotalTests,
                    createdAt    = s.CreatedAt
                })
                .ToListAsync();

            return Ok(submissions);
        }
    }
}