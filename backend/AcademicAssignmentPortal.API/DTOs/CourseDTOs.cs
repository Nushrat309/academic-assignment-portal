using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace AcademicAssignmentPortal.API.DTOs
{
    public class CourseRequest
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

    public class CourseResponse
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public int StudentCount { get; set; }
        public int SubjectCount { get; set; }
    }

    public class EnrollmentRequest
    {
        [Required]
        public Guid StudentId { get; set; }
    }

    public class EnrolledStudentResponse
    {
        public Guid EnrollmentId { get; set; }
        public Guid StudentId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public DateTime EnrolledAt { get; set; }
    }

    public class CourseSubjectResponse
    {
        public Guid CourseSubjectId { get; set; }
        public Guid CourseId { get; set; }
        public string CourseName { get; set; } = string.Empty;
        public Guid SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public string SubjectCode { get; set; } = string.Empty;
        public Guid? TeacherId { get; set; }
        public string? TeacherName { get; set; }
    }
}
