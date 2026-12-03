using BCrypt.Net;
using Microsoft.EntityFrameworkCore;
using Myapi.Data;
using Myapi.Models;

namespace Myapi.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(DataContext context)
        {
            await context.Database.MigrateAsync();

            // Create Admin role
            if (!await context.Roles.AnyAsync(r => r.Rolename == "Admin"))
            {
                context.Roles.Add(new Role
                {
                    Rolename = "Admin"
                });
            }

            // Create User role
            if (!await context.Roles.AnyAsync(r => r.Rolename == "User"))
            {
                context.Roles.Add(new Role
                {
                    Rolename = "User"
                });
            }

            await context.SaveChangesAsync();

            // Get Admin role
            var adminRole = await context.Roles
                .FirstAsync(r => r.Rolename == "Admin");

            // Create admin user if missing
            var adminUser = await context.Users
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.UserName == "admin");

            if (adminUser == null)
            {
                adminUser = new User
                {
                    UserName = "admin",
                    UserEmail = "admin@gmail.com",
                    Password = BCrypt.Net.BCrypt.HashPassword("Admin@123")
                };

                context.Users.Add(adminUser);
                await context.SaveChangesAsync();
            }

            // Ensure admin has Admin role
            bool adminRoleAssigned = await context.UserRoles
                .AnyAsync(ur =>
                    ur.UserId == adminUser.UserId &&
                    ur.RoleId == adminRole.RoleId);

            if (!adminRoleAssigned)
            {
                context.UserRoles.Add(new UserRole
                {
                    UserId = adminUser.UserId,
                    RoleId = adminRole.RoleId
                });

                await context.SaveChangesAsync();
            }
        }
    }
}