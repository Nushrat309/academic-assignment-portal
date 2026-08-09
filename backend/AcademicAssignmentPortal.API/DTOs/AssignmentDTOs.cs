using System;
using System.ComponentModel.DataAnnotations;

namespace AcademicAssignmentPortal.API.DTOs
{
    public class AssignmentRequest
    {
        [Required]
        [StringLength(200, MinimumLength = 3)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        [Required]
        public DateTime Deadline { get; set; }

        [Required]
        [Range(1, 1000, ErrorMessage = "Max Marks must be between 1 and 1000.")]
        public int MaxMarks { get; set; }

        [Required]
        [RegularExpression("^(Draft|Published)$", ErrorMessage = "Status must be 'Draft' or 'Published'.")]
        public string Status { get; set; } = "Draft";

        [Required]
        public Guid CourseSubjectId { get; set; }
    }

    public class AssignmentResponse
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime Deadline { get; set; }
        public int MaxMarks { get; set; }
        public string Status { get; set; } = string.Empty;
        
        public Guid CourseSubjectId { get; set; }
        public Guid CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public Guid SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        
        public Guid TeacherId { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public int SubmissionsCount { get; set; }
    }
}
