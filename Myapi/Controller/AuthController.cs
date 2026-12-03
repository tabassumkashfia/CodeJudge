using Myapi.Data;
using Microsoft.AspNetCore.Mvc;
using Myapi.Models;
using Microsoft.EntityFrameworkCore;
using Myapi.DTOs.UserDTOs;
using Myapi.Services;
using AutoMapper;
using BCrypt.Net;

namespace Myapi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly DataContext _context;
        private readonly JwtService _jwtService;
        private readonly IMapper _mapper;
        public AuthController(DataContext context, JwtService jwtService, IMapper mapper)
        {
            _context = context;
            _jwtService = jwtService;
            _mapper = mapper;
        }

        [HttpPost("login")]
public async Task<IActionResult> Login([FromBody] LoginDto dto)
{
   // Login
var user = await _context.Users
    .Include(u => u.UserRoles)
        .ThenInclude(ur => ur.Role)   // ← loads Role.Rolename
    .FirstOrDefaultAsync(u => u.UserName == dto.Username);
    if (user == null)
        return Unauthorized("Invalid credentials");

    bool isValidPassword = BCrypt.Net.BCrypt.Verify(dto.Password, user.Password);

    if (!isValidPassword)
        return Unauthorized("Invalid credentials");

    var token = _jwtService.GenerateToken(user);

return Ok(new
{
    message = "Login successful",
    token,
    user = new
    {
        id       = user.UserId,
        username = user.UserName,
        email    = user.UserEmail,
        roles    = user.UserRoles.Select(ur => ur.Role!.Rolename).ToList() // ← ADD
    }
});
}

       [HttpPost("register")]
public async Task<ActionResult> Register([FromBody] RegistrationRequestDTO dto)
{
    if (!ModelState.IsValid)
        return BadRequest(ModelState);
    if (dto == null)
        return BadRequest("Invalid data");

    var existingUser = await _context.Users
        .FirstOrDefaultAsync(u => u.UserEmail == dto.UserEmail);

    if (existingUser != null)
        return BadRequest("User already exists");

    var hashedPassword = BCrypt.Net.BCrypt.HashPassword(dto.Password);

    var userRole = await _context.Roles
        .FirstOrDefaultAsync(r => r.Rolename == "User");

    if (userRole == null)
        return BadRequest("Default role not found");

    var userToCreate = new User
    {
        UserName = dto.UserName,
        UserEmail = dto.UserEmail,
        Password = hashedPassword,
        UserRoles = new List<UserRole>
        {
            new UserRole { RoleId = userRole.RoleId }
        }
    };

    await _context.Users.AddAsync(userToCreate);
    await _context.SaveChangesAsync();

    // ← CHANGE: reload user with roles fully included
    var savedUser = await _context.Users
        .Include(u => u.UserRoles)
            .ThenInclude(ur => ur.Role)
        .FirstOrDefaultAsync(u => u.UserId == userToCreate.UserId);

    // ← CHANGE: generate token from savedUser, not userToCreate
    var token = _jwtService.GenerateToken(savedUser!);

    var userTosend = _mapper.Map<RegistrationResponseDTO>(savedUser!);

    return Ok(new
    {
        token,
        user = userTosend
    });
}
    }
}