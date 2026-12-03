using System.ComponentModel.DataAnnotations;
namespace Myapi.DTOs.UserDTOs

{
    public class RegistrationRequestDTO
    {
        [Required]

        public string UserName { get; set; } = string.Empty;
        [Required]
        [EmailAddress]
        public string UserEmail { get; set; }= string.Empty;
        [Required]
         [MinLength(8, ErrorMessage = "Password must be at least 8 characters long.")]
        public string Password { get; set; }= string.Empty;
        [Required]
        [Compare("Password")]
        public string ConfirmPassword { get; set; }= string.Empty;
    }
} 