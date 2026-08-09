using System;

namespace AcademicAssignmentPortal.API.Models
{
    public class Submission
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid AssignmentId { get; set; }
        public Assignment Assignment { get; set; } = null!;

        public Guid StudentId { get; set; }
        public User Student { get; set; } = null!;

        public string SubmittedContent { get; set; } = string.Empty;
        public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

        public string Status { get; set; } = "Submitted"; // "Submitted", "Graded", "Late"
        public int? Marks { get; set; }
        public string? Feedback { get; set; }
        
        public DateTime? GradedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
