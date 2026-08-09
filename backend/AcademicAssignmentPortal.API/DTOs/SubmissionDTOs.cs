using System;
using System.ComponentModel.DataAnnotations;

namespace AcademicAssignmentPortal.API.DTOs
{
    public class SubmissionRequest
    {
        [Required]
        [MinLength(1, ErrorMessage = "Submitted content cannot be empty.")]
        public string SubmittedContent { get; set; } = string.Empty;
    }

    public class SubmissionResponse
    {
        public Guid Id { get; set; }
        public Guid AssignmentId { get; set; }
        public string AssignmentTitle { get; set; } = string.Empty;
        public int MaxMarks { get; set; }
        public DateTime Deadline { get; set; }

        public Guid StudentId { get; set; }
        public string StudentName { get; set; } = string.Empty;
        public string StudentEmail { get; set; } = string.Empty;

        public string SubmittedContent { get; set; } = string.Empty;
        public DateTime SubmittedAt { get; set; }
        public string Status { get; set; } = string.Empty;

        public int? Marks { get; set; }
        public string? Feedback { get; set; }
        public DateTime? GradedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class GradeSubmissionRequest
    {
        [Required]
        [Range(0, 1000, ErrorMessage = "Marks must be a positive number.")]
        public int Marks { get; set; }

        [StringLength(1000)]
        public string Feedback { get; set; } = string.Empty;
    }
}
