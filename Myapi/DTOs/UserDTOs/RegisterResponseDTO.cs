using System.ComponentModel.DataAnnotations;
namespace Myapi.DTOs.UserDTOs

{
    public class RegistrationResponseDTO
    {
      

        public string UserName { get; set; } = string.Empty;
      
        public string UserEmail { get; set; }= string.Empty;
      
    }
} 