using Myapi.Data;
using Microsoft.AspNetCore.Mvc;
using Myapi.Models;
using Microsoft.EntityFrameworkCore;


namespace Myapi.Controller
{
    [ApiController]
    [Route("api/[controller]")]
   public class RoleController : ControllerBase
    {
        // Variable for database access
        private readonly DataContext _context;

        // Constructor
        // ASP.NET automatically sends database context here
        public RoleController(DataContext context)
        {
            // Store database context inside _context variable
            _context = context;
        }

        // GET: api/role
        [HttpGet]

        // Method to get all roles
        public ActionResult GetAll()
        {
            // Get all data from Roles table
            var roles = _context.Roles.ToList();

            // Return status 200 OK with roles data
            return Ok(roles);
        }

        // POST: api/role
        [HttpPost]

        // Method to create a new role
        public ActionResult Create([FromBody] Role role)
        {
            // Check if request body is empty
            if (role == null)
            {
                // Return 400 Bad Request
                return BadRequest();
            }

            // Add role into database table
            _context.Roles.Add(role);

            // Save changes to database
            _context.SaveChanges();

            // Return inserted role with 200 OK
            return Ok("Yes updated");
        }
    }
}