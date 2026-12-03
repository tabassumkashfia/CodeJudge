using Myapi.Data;
using Microsoft.AspNetCore.Mvc;
using Myapi.Models;
using Microsoft.EntityFrameworkCore;
using Myapi.DTOs.ProblemDTOs;
using Myapi.Services;
using AutoMapper;
[ApiController]
[Route("api/topics")]
public class TopicController : ControllerBase
{
    private readonly  DataContext _context;
    private readonly IMapper _mapper;

    public TopicController(DataContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    [HttpPost]
    public async Task<IActionResult> Create(Topic topic)
    {
        _context.Topics.Add(topic);
        await _context.SaveChangesAsync();
        return Ok(topic);
    }

    [HttpGet]
public async Task<IActionResult> GetAll()
{
    var topics = await _context.Topics.ToListAsync();

    var result = _mapper.Map<List<TopicResponseDto>>(topics);

    return Ok(result);
}
[HttpGet("{id}/problems")]
public async Task<IActionResult> GetProblemsByTopic(int id)
{
    var topic = await _context.Topics
        .Include(t => t.TopicProblems)
            .ThenInclude(tp => tp.Problem)
        .FirstOrDefaultAsync(t => t.Id == id);

    if (topic == null)
        return NotFound();

    var problems = topic.TopicProblems
        .Select(tp => tp.Problem)
        .ToList();

    var result = _mapper.Map<List<ProblemListDto>>(problems);

    return Ok(result);
}
}