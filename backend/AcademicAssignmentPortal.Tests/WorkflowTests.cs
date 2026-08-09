using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;
using AcademicAssignmentPortal.API.Controllers;
using AcademicAssignmentPortal.API.Data;
using AcademicAssignmentPortal.API.DTOs;
using AcademicAssignmentPortal.API.Models;

namespace AcademicAssignmentPortal.Tests
{
    public class WorkflowTests
    {
        private ApplicationDbContext GetInMemoryContext()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            
            return new ApplicationDbContext(options);
        }

        private void SetUserContext(ControllerBase controller, string userId, string role, string name = "Test User")
        {
            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, role),
                new Claim(ClaimTypes.Name, name)
            };
            var identity = new ClaimsIdentity(claims, "TestAuth");
            var principal = new ClaimsPrincipal(identity);

            controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = principal }
            };
        }

        private async Task SeedBasicData(ApplicationDbContext context, Guid courseId, Guid subjectId, Guid courseSubjectId, Guid teacherId, Guid studentId)
        {
            // Seed Users
            context.Users.Add(new User { Id = teacherId, Name = "Teacher", Email = "teacher@test.com", Role = "Teacher" });
            context.Users.Add(new User { Id = studentId, Name = "Student", Email = "student@test.com", Role = "Student" });

            // Seed Course & Subject
            context.Courses.Add(new Course { Id = courseId, Name = "Test Course", Code = "TC-101" });
            context.Subjects.Add(new Subject { Id = subjectId, Name = "Test Subject", Code = "TS-101" });

            // Seed CourseSubject assignment
            context.CourseSubjects.Add(new CourseSubject
            {
                Id = courseSubjectId,
                CourseId = courseId,
                SubjectId = subjectId,
                TeacherId = teacherId
            });

            // Seed Enrollment
            context.Enrollments.Add(new Enrollment
            {
                Id = Guid.NewGuid(),
                CourseId = courseId,
                StudentId = studentId
            });

            await context.SaveChangesAsync();
        }

        [Fact]
        public async Task CreateAssignment_PublishedWithPastDeadline_ReturnsBadRequest()
        {
            // Arrange
            using var context = GetInMemoryContext();
            var teacherId = Guid.NewGuid();
            var courseSubjectId = Guid.NewGuid();
            await SeedBasicData(context, Guid.NewGuid(), Guid.NewGuid(), courseSubjectId, teacherId, Guid.NewGuid());

            var controller = new AssignmentsController(context);
            SetUserContext(controller, teacherId.ToString(), "Teacher");

            var request = new AssignmentRequest
            {
                Title = "Past Deadline Assignment",
                Description = "This should fail",
                Deadline = DateTime.UtcNow.AddMinutes(-5), // Past deadline
                MaxMarks = 100,
                Status = "Published",
                CourseSubjectId = courseSubjectId
            };

            // Act
            var result = await controller.CreateAssignment(request);

            // Assert
            Assert.IsType<BadRequestObjectResult>(result.Result);
        }

        [Fact]
        public async Task SubmitAssignment_NotEnrolledStudent_ReturnsBadRequest()
        {
            // Arrange
            using var context = GetInMemoryContext();
            var teacherId = Guid.NewGuid();
            var courseSubjectId = Guid.NewGuid();
            var studentId = Guid.NewGuid(); // Not enrolled
            var courseId = Guid.NewGuid();
            var subjectId = Guid.NewGuid();

            // Seed basic data but without enrolling this student
            context.Users.Add(new User { Id = teacherId, Name = "Teacher", Email = "teacher@test.com", Role = "Teacher" });
            context.Users.Add(new User { Id = studentId, Name = "Student", Email = "student@test.com", Role = "Student" });
            context.Courses.Add(new Course { Id = courseId, Name = "Test Course", Code = "TC-101" });
            context.Subjects.Add(new Subject { Id = subjectId, Name = "Test Subject", Code = "TS-101" });
            context.CourseSubjects.Add(new CourseSubject
            {
                Id = courseSubjectId,
                CourseId = courseId,
                SubjectId = subjectId,
                TeacherId = teacherId
            });

            var assignmentId = Guid.NewGuid();
            context.Assignments.Add(new Assignment
            {
                Id = assignmentId,
                Title = "Enrolled Check Assignment",
                Deadline = DateTime.UtcNow.AddDays(1),
                MaxMarks = 100,
                Status = "Published",
                CourseSubjectId = courseSubjectId,
                TeacherId = teacherId
            });
            await context.SaveChangesAsync();

            var controller = new SubmissionsController(context);
            SetUserContext(controller, studentId.ToString(), "Student");

            var request = new SubmissionRequest { SubmittedContent = "My answer" };

            // Act
            var result = await controller.SubmitAssignment(assignmentId, request);

            // Assert
            Assert.IsType<BadRequestObjectResult>(result.Result);
        }

        [Fact]
        public async Task SubmitAssignment_AfterDeadline_SetsStatusToLate()
        {
            // Arrange
            using var context = GetInMemoryContext();
            var teacherId = Guid.NewGuid();
            var courseSubjectId = Guid.NewGuid();
            var studentId = Guid.NewGuid();
            var courseId = Guid.NewGuid();
            var subjectId = Guid.NewGuid();
            
            await SeedBasicData(context, courseId, subjectId, courseSubjectId, teacherId, studentId);

            var assignmentId = Guid.NewGuid();
            context.Assignments.Add(new Assignment
            {
                Id = assignmentId,
                Title = "Late Assignment",
                Deadline = DateTime.UtcNow.AddHours(-1), // Past
                MaxMarks = 100,
                Status = "Published",
                CourseSubjectId = courseSubjectId,
                TeacherId = teacherId
            });
            await context.SaveChangesAsync();

            var controller = new SubmissionsController(context);
            SetUserContext(controller, studentId.ToString(), "Student");

            var request = new SubmissionRequest { SubmittedContent = "Late answer" };

            // Act
            var result = await controller.SubmitAssignment(assignmentId, request);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result.Result);
            var response = Assert.IsType<SubmissionResponse>(okResult.Value);
            Assert.Equal("Late", response.Status);
        }

        [Fact]
        public async Task UpdateSubmission_AfterDeadline_ReturnsBadRequest()
        {
            // Arrange
            using var context = GetInMemoryContext();
            var teacherId = Guid.NewGuid();
            var courseSubjectId = Guid.NewGuid();
            var studentId = Guid.NewGuid();
            var courseId = Guid.NewGuid();
            var subjectId = Guid.NewGuid();
            
            await SeedBasicData(context, courseId, subjectId, courseSubjectId, teacherId, studentId);

            var assignmentId = Guid.NewGuid();
            var assignment = new Assignment
            {
                Id = assignmentId,
                Title = "Deadline Update Assignment",
                Deadline = DateTime.UtcNow.AddHours(-1), // Deadline in the past
                MaxMarks = 100,
                Status = "Published",
                CourseSubjectId = courseSubjectId,
                TeacherId = teacherId
            };
            context.Assignments.Add(assignment);

            var submissionId = Guid.NewGuid();
            context.Submissions.Add(new Submission
            {
                Id = submissionId,
                AssignmentId = assignmentId,
                StudentId = studentId,
                SubmittedContent = "Initial content",
                SubmittedAt = DateTime.UtcNow.AddHours(-2),
                Status = "Submitted"
            });
            await context.SaveChangesAsync();

            var controller = new SubmissionsController(context);
            SetUserContext(controller, studentId.ToString(), "Student");

            var request = new SubmissionRequest { SubmittedContent = "Updated content" };

            // Act
            var result = await controller.UpdateSubmission(submissionId, request);

            // Assert
            Assert.IsType<BadRequestObjectResult>(result);
        }

        [Fact]
        public async Task GradeSubmission_MarksExceedMaxMarks_ReturnsBadRequest()
        {
            // Arrange
            using var context = GetInMemoryContext();
            var teacherId = Guid.NewGuid();
            var courseSubjectId = Guid.NewGuid();
            var studentId = Guid.NewGuid();
            var courseId = Guid.NewGuid();
            var subjectId = Guid.NewGuid();
            
            await SeedBasicData(context, courseId, subjectId, courseSubjectId, teacherId, studentId);

            var assignmentId = Guid.NewGuid();
            context.Assignments.Add(new Assignment
            {
                Id = assignmentId,
                Title = "Grading Assignment",
                Deadline = DateTime.UtcNow.AddDays(1),
                MaxMarks = 50, // Max marks is 50
                Status = "Published",
                CourseSubjectId = courseSubjectId,
                TeacherId = teacherId
            });

            var submissionId = Guid.NewGuid();
            context.Submissions.Add(new Submission
            {
                Id = submissionId,
                AssignmentId = assignmentId,
                StudentId = studentId,
                SubmittedContent = "My answer",
                Status = "Submitted"
            });
            await context.SaveChangesAsync();

            var controller = new SubmissionsController(context);
            SetUserContext(controller, teacherId.ToString(), "Teacher");

            var request = new GradeSubmissionRequest
            {
                Marks = 55, // Greater than 50
                Feedback = "Great job but too high marks"
            };

            // Act
            var result = await controller.GradeSubmission(submissionId, request);

            // Assert
            Assert.IsType<BadRequestObjectResult>(result);
        }
    }
}
