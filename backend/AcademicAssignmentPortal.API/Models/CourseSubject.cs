using System;
using System.Collections.Generic;

namespace AcademicAssignmentPortal.API.Models
{
    public class CourseSubject
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        
        public Guid CourseId { get; set; }
        public Course Course { get; set; } = null!;

        public Guid SubjectId { get; set; }
        public Subject Subject { get; set; } = null!;

        public Guid? TeacherId { get; set; }
        public User? Teacher { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Relationships
        public ICollection<Assignment> Assignments { get; set; } = new List<Assignment>();
    }
}
