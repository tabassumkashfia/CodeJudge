namespace Myapi.Models
{
    public class Role
    {
        public int RoleId { get; set; }
        public string Rolename { get; set; } = string.Empty;
        public ICollection<UserRole>? UserRoles { get; set; }
    }
}