using Microsoft.AspNetCore.Mvc;
using Myapi.DTOs.ProblemDTOs;
using Myapi.DTOs.CodeDTOs;
using Myapi.Services;
using Myapi.Interface;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

[ApiController]
[Route("api/judge0")]
public class Judge0Controller : ControllerBase
{
    private readonly IJudge0Service _service;

    public Judge0Controller(IJudge0Service service)
    {
        _service = service;
    }

    [HttpPost("run")]
    public async Task<IActionResult> Run([FromBody] RunCodeDto dto)
    {
        var result = await _service.RunCodeAsync(
            dto.SourceCode,
            dto.LanguageId,
            dto.Input);

        return Ok(result);
    }

    [HttpPost("submit")]
    [Authorize]
    public async Task<IActionResult> Submit([FromBody] SubmitCodeDto dto)
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userIdStr == null || !int.TryParse(userIdStr, out int userId))
            return Unauthorized();

        var result = await _service.SubmitCodeAsync(
            dto.Code,
            dto.LanguageId,
            dto.ProblemId,
            userId
        );

        return Ok(result);
    }
}