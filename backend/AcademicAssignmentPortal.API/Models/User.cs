using System;
using System.Collections.Generic;

namespace AcademicAssignmentPortal.API.Models
{
    public class User
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty; // "Admin", "Teacher", "Student"
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Relationships
        public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
        public ICollection<CourseSubject> CourseSubjects { get; set; } = new List<CourseSubject>(); // For teachers
        public ICollection<Submission> Submissions { get; set; } = new List<Submission>(); // For students
    }
}
