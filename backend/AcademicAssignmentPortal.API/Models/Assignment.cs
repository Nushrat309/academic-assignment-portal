using System;
using System.Collections.Generic;

namespace AcademicAssignmentPortal.API.Models
{
    public class Assignment
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime Deadline { get; set; }
        public int MaxMarks { get; set; }
        public string Status { get; set; } = "Draft"; // "Draft", "Published"
        
        public Guid CourseSubjectId { get; set; }
        public CourseSubject CourseSubject { get; set; } = null!;

        public Guid TeacherId { get; set; }
        public User Teacher { get; set; } = null!;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Relationships
        public ICollection<Submission> Submissions { get; set; } = new List<Submission>();
    }
}
