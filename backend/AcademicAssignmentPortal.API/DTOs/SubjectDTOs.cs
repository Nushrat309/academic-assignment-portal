using System;
using System.ComponentModel.DataAnnotations;

namespace AcademicAssignmentPortal.API.DTOs
{
    public class SubjectRequest
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [StringLength(20, MinimumLength = 2)]
        public string Code { get; set; } = string.Empty;

        [StringLength(500)]
        public string Description { get; set; } = string.Empty;
    }

    public class SubjectResponse
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }

    public class AssignSubjectRequest
    {
        [Required]
        public Guid CourseId { get; set; }

        [Required]
        public Guid SubjectId { get; set; }

        public Guid? TeacherId { get; set; }
    }
}
