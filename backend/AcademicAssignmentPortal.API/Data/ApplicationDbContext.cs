using Microsoft.EntityFrameworkCore;
using AcademicAssignmentPortal.API.Models;
using AcademicAssignmentPortal.API.Services;
using System;

namespace AcademicAssignmentPortal.API.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Course> Courses { get; set; } = null!;
        public DbSet<Subject> Subjects { get; set; } = null!;
        public DbSet<CourseSubject> CourseSubjects { get; set; } = null!;
        public DbSet<Enrollment> Enrollments { get; set; } = null!;
        public DbSet<Assignment> Assignments { get; set; } = null!;
        public DbSet<Submission> Submissions { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // User configuration
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            // CourseSubject configuration (Course + Subject should be unique, or can have multiple with different teachers)
            // Let's make CourseId + SubjectId unique
            modelBuilder.Entity<CourseSubject>()
                .HasIndex(cs => new { cs.CourseId, cs.SubjectId })
                .IsUnique();

            // Enrollment configuration (Student + Course unique)
            modelBuilder.Entity<Enrollment>()
                .HasIndex(e => new { e.StudentId, e.CourseId })
                .IsUnique();

            // Submission configuration (Student + Assignment unique)
            modelBuilder.Entity<Submission>()
                .HasIndex(s => new { s.StudentId, s.AssignmentId })
                .IsUnique();

            // Cascades and relationships
            modelBuilder.Entity<CourseSubject>()
                .HasOne(cs => cs.Course)
                .WithMany(c => c.CourseSubjects)
                .HasForeignKey(cs => cs.CourseId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CourseSubject>()
                .HasOne(cs => cs.Subject)
                .WithMany(s => s.CourseSubjects)
                .HasForeignKey(cs => cs.SubjectId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CourseSubject>()
                .HasOne(cs => cs.Teacher)
                .WithMany(u => u.CourseSubjects)
                .HasForeignKey(cs => cs.TeacherId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Enrollment>()
                .HasOne(e => e.Course)
                .WithMany(c => c.Enrollments)
                .HasForeignKey(e => e.CourseId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Enrollment>()
                .HasOne(e => e.Student)
                .WithMany(u => u.Enrollments)
                .HasForeignKey(e => e.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Assignment>()
                .HasOne(a => a.CourseSubject)
                .WithMany(cs => cs.Assignments)
                .HasForeignKey(a => a.CourseSubjectId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Assignment>()
                .HasOne(a => a.Teacher)
                .WithMany()
                .HasForeignKey(a => a.TeacherId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Submission>()
                .HasOne(s => s.Assignment)
                .WithMany(a => a.Submissions)
                .HasForeignKey(s => s.AssignmentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Submission>()
                .HasOne(s => s.Student)
                .WithMany(u => u.Submissions)
                .HasForeignKey(s => s.StudentId)
                .OnDelete(DeleteBehavior.Cascade);

            // Seed Data
            var hasher = new PasswordHasher();

            var adminId = Guid.Parse("c8a2ef85-30eb-485a-8b1e-b8d94e24ef54");
            var teacherId = Guid.Parse("d6b490db-3b5f-46fa-90f7-111b15112cc1");
            var studentId = Guid.Parse("f7a5522e-bb9b-43b6-94be-8b29f04ee8dd");

            var courseId = Guid.Parse("b19329df-6d75-47e2-8991-382a392ef43c");
            var subjectId = Guid.Parse("a0d5cbe9-6f11-477d-94c6-43e990c6114a");
            var courseSubjectId = Guid.Parse("a642e12e-3351-419b-a010-09e4d6d6fe34");
            var enrollmentId = Guid.Parse("e742ef89-3221-41bb-b890-08e6f6f6fe36");

            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = adminId,
                    Name = "School Admin",
                    Email = "admin@portal.com",
                    PasswordHash = hasher.HashPassword("Admin@123"),
                    Role = "Admin",
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                },
                new User
                {
                    Id = teacherId,
                    Name = "Professor Newton",
                    Email = "teacher@portal.com",
                    PasswordHash = hasher.HashPassword("Teacher@123"),
                    Role = "Teacher",
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                },
                new User
                {
                    Id = studentId,
                    Name = "John Doe",
                    Email = "student@portal.com",
                    PasswordHash = hasher.HashPassword("Student@123"),
                    Role = "Student",
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                }
            );

            modelBuilder.Entity<Course>().HasData(
                new Course
                {
                    Id = courseId,
                    Name = "Grade 12 Science",
                    Code = "G12-SCI",
                    Description = "High School Grade 12 Science Stream",
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                }
            );

            modelBuilder.Entity<Subject>().HasData(
                new Subject
                {
                    Id = subjectId,
                    Name = "Advanced Physics",
                    Code = "PHY-102",
                    Description = "Electromagnetism, Quantum Mechanics, and Relativity",
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                }
            );

            modelBuilder.Entity<CourseSubject>().HasData(
                new CourseSubject
                {
                    Id = courseSubjectId,
                    CourseId = courseId,
                    SubjectId = subjectId,
                    TeacherId = teacherId,
                    CreatedAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                }
            );

            modelBuilder.Entity<Enrollment>().HasData(
                new Enrollment
                {
                    Id = enrollmentId,
                    StudentId = studentId,
                    CourseId = courseId,
                    EnrolledAt = DateTime.SpecifyKind(new DateTime(2026, 8, 1), DateTimeKind.Utc)
                }
            );
        }
    }
}
