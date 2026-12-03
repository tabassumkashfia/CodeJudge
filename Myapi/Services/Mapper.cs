using AutoMapper;
using Myapi.DTOs.UserDTOs;
using Myapi.DTOs.ProblemDTOs;
using Myapi.DTOs.SubmissionDTOs;
using Myapi.Models;

namespace Myapi.Services
{
    public class Mapper : Profile
    {
        public Mapper()
        {
            // User mappings
            CreateMap<RegistrationRequestDTO, User>();
            CreateMap<User, RegistrationResponseDTO>();

            // Problem List DTO (lightweight)
            CreateMap<Problem, ProblemListDto>();

            // Problem Detail DTO (full page)
            CreateMap<Problem, ProblemDetailDto>()
                .ForMember(dest => dest.Topics,
                    opt => opt.MapFrom(src =>
                        src.TopicProblems.Select(tp => tp.Topic.Name).ToList()
                    ))
                .ForMember(dest => dest.TestCases,
                    opt => opt.MapFrom(src => src.TestCases));

            // Topic mappings
            CreateMap<Topic, TopicResponseDto>()
                .ForMember(dest => dest.ProblemCount,
                    opt => opt.MapFrom(src => src.TopicProblems.Count));

            // TestCase mappings
            CreateMap<TestCase, TestCaseResponseDto>();
            CreateMap<TestCaseCreateDto, TestCase>();

            // Submission mappings
            CreateMap<SubmitCodeDto, Submission>();
            CreateMap<Submission, SubmissionResultDto>();
            // Submission mappings
CreateMap<SubmitCodeDto, Submission>();
CreateMap<Submission, SubmissionResultDto>();

// ← ADD THESE
CreateMap<Submission, SubmissionHistoryDto>()
    .ForMember(dest => dest.SubmissionId,  opt => opt.MapFrom(src => src.Id))
    .ForMember(dest => dest.SubmittedAt,   opt => opt.MapFrom(src => src.CreatedAt))
    .ForMember(dest => dest.PassedCount,   opt => opt.MapFrom(src => src.PassedTests))
    .ForMember(dest => dest.TotalCount,    opt => opt.MapFrom(src => src.TotalTests));
        }
    }
}