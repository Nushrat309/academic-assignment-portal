using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using AcademicAssignmentPortal.API.Data;
using AcademicAssignmentPortal.API.DTOs;
using AcademicAssignmentPortal.API.Models;

namespace AcademicAssignmentPortal.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class SubmissionsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SubmissionsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Student: Get all of my submissions
        [HttpGet("my")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<IEnumerable<SubmissionResponse>>> GetMySubmissions()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var submissions = await _context.Submissions
                .Include(s => s.Assignment)
                    .ThenInclude(a => a.CourseSubject)
                        .ThenInclude(cs => cs.Subject)
                .Where(s => s.StudentId == userId)
                .OrderByDescending(s => s.SubmittedAt)
                .Select(s => new SubmissionResponse
                {
                    Id = s.Id,
                    AssignmentId = s.AssignmentId,
                    AssignmentTitle = s.Assignment.Title,
                    MaxMarks = s.Assignment.MaxMarks,
                    Deadline = s.Assignment.Deadline,
                    StudentId = s.StudentId,
                    StudentName = s.Student.Name,
                    StudentEmail = s.Student.Email,
                    SubmittedContent = s.SubmittedContent,
                    SubmittedAt = s.SubmittedAt,
                    Status = s.Status,
                    Marks = s.Marks,
                    Feedback = s.Feedback,
                    GradedAt = s.GradedAt,
                    UpdatedAt = s.UpdatedAt
                })
                .ToListAsync();

            return Ok(submissions);
        }

        // Student/Teacher/Admin: Get a submission by Assignment ID
        [HttpGet("assignment/{assignmentId}")]
        public async Task<ActionResult<SubmissionResponse>> GetSubmissionByAssignment(Guid assignmentId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var assignment = await _context.Assignments
                .Include(a => a.CourseSubject)
                .FirstOrDefaultAsync(a => a.Id == assignmentId);

            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            if (role == "Student")
            {
                var submission = await _context.Submissions
                    .Include(s => s.Student)
                    .Include(s => s.Assignment)
                    .FirstOrDefaultAsync(s => s.AssignmentId == assignmentId && s.StudentId == userId);

                if (submission == null)
                {
                    return NotFound(new { message = "Submission not found for this student." });
                }

                return Ok(MapToResponse(submission));
            }
            else if (role == "Teacher")
            {
                if (assignment.TeacherId != userId)
                {
                    return Forbid();
                }

                // If teacher, they should use the list endpoint, but if they ask for a specific student, they need student query param.
                // For this endpoint, we'll return the first one or BadRequest if multiple. Let's support getting a student's submission.
                var studentIdQuery = Request.Query["studentId"].ToString();
                if (string.IsNullOrEmpty(studentIdQuery) || !Guid.TryParse(studentIdQuery, out Guid queryStudentId))
                {
                    return BadRequest(new { message = "Teacher must specify a studentId query parameter." });
                }

                var submission = await _context.Submissions
                    .Include(s => s.Student)
                    .Include(s => s.Assignment)
                    .FirstOrDefaultAsync(s => s.AssignmentId == assignmentId && s.StudentId == queryStudentId);

                if (submission == null)
                {
                    return NotFound(new { message = "Submission not found for this student." });
                }

                return Ok(MapToResponse(submission));
            }
            else // Admin
            {
                var studentIdQuery = Request.Query["studentId"].ToString();
                if (string.IsNullOrEmpty(studentIdQuery) || !Guid.TryParse(studentIdQuery, out Guid queryStudentId))
                {
                    return BadRequest(new { message = "Admin must specify a studentId query parameter." });
                }

                var submission = await _context.Submissions
                    .Include(s => s.Student)
                    .Include(s => s.Assignment)
                    .FirstOrDefaultAsync(s => s.AssignmentId == assignmentId && s.StudentId == queryStudentId);

                if (submission == null)
                {
                    return NotFound(new { message = "Submission not found for this student." });
                }

                return Ok(MapToResponse(submission));
            }
        }

        // Student: Submit answer
        [HttpPost("assignment/{assignmentId}")]
        [Authorize(Roles = "Student")]
        public async Task<ActionResult<SubmissionResponse>> SubmitAssignment(Guid assignmentId, SubmissionRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var assignment = await _context.Assignments
                .Include(a => a.CourseSubject)
                .FirstOrDefaultAsync(a => a.Id == assignmentId);

            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            // Verify assignment is published
            if (assignment.Status != "Published")
            {
                return BadRequest(new { message = "Cannot submit to an assignment that is not published." });
            }

            // Verify student is enrolled in the course
            var isEnrolled = await _context.Enrollments
                .AnyAsync(e => e.StudentId == userId && e.CourseId == assignment.CourseSubject.CourseId);
            if (!isEnrolled)
            {
                return BadRequest(new { message = "You are not enrolled in the course for this assignment." });
            }

            // Verify student hasn't already submitted
            var existingSubmission = await _context.Submissions
                .AnyAsync(s => s.AssignmentId == assignmentId && s.StudentId == userId);
            if (existingSubmission)
            {
                return BadRequest(new { message = "You have already submitted this assignment. Use the update endpoint if editing is allowed." });
            }

            // Check if submission is late
            var isLate = DateTime.UtcNow > assignment.Deadline;
            var status = isLate ? "Late" : "Submitted";

            var submission = new Submission
            {
                AssignmentId = assignmentId,
                StudentId = userId,
                SubmittedContent = request.SubmittedContent,
                SubmittedAt = DateTime.UtcNow,
                Status = status
            };

            _context.Submissions.Add(submission);
            await _context.SaveChangesAsync();

            // Load relations for mapping
            await _context.Entry(submission).Reference(s => s.Student).LoadAsync();
            await _context.Entry(submission).Reference(s => s.Assignment).LoadAsync();

            return Ok(MapToResponse(submission));
        }

        // Student: Edit/Update submission (before deadline, and if not graded)
        [HttpPut("{id}")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> UpdateSubmission(Guid id, SubmissionRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var submission = await _context.Submissions
                .Include(s => s.Assignment)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (submission == null)
            {
                return NotFound(new { message = "Submission not found." });
            }

            // Verify ownership
            if (submission.StudentId != userId)
            {
                return Forbid();
            }

            // Verify submission is not graded yet
            if (submission.Status == "Graded" || submission.Marks.HasValue)
            {
                return BadRequest(new { message = "Cannot update a submission that has already been graded." });
            }

            // Verify deadline has not passed
            if (DateTime.UtcNow > submission.Assignment.Deadline)
            {
                return BadRequest(new { message = "Cannot update your submission after the deadline." });
            }

            submission.SubmittedContent = request.SubmittedContent;
            submission.UpdatedAt = DateTime.UtcNow;

            _context.Entry(submission).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Teacher: List submissions for their assignment
        [HttpGet("assignment/{assignmentId}/list")]
        [Authorize(Roles = "Teacher,Admin")]
        public async Task<ActionResult<IEnumerable<SubmissionResponse>>> GetAssignmentSubmissions(Guid assignmentId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var assignment = await _context.Assignments
                .Include(a => a.CourseSubject)
                .FirstOrDefaultAsync(a => a.Id == assignmentId);

            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            // Authorization: must be the teacher assigned to this course subject (or admin)
            if (role == "Teacher" && assignment.TeacherId != userId)
            {
                return Forbid();
            }

            var submissions = await _context.Submissions
                .Include(s => s.Student)
                .Include(s => s.Assignment)
                .Where(s => s.AssignmentId == assignmentId)
                .OrderBy(s => s.Student.Name)
                .Select(s => new SubmissionResponse
                {
                    Id = s.Id,
                    AssignmentId = s.AssignmentId,
                    AssignmentTitle = s.Assignment.Title,
                    MaxMarks = s.Assignment.MaxMarks,
                    Deadline = s.Assignment.Deadline,
                    StudentId = s.StudentId,
                    StudentName = s.Student.Name,
                    StudentEmail = s.Student.Email,
                    SubmittedContent = s.SubmittedContent,
                    SubmittedAt = s.SubmittedAt,
                    Status = s.Status,
                    Marks = s.Marks,
                    Feedback = s.Feedback,
                    GradedAt = s.GradedAt,
                    UpdatedAt = s.UpdatedAt
                })
                .ToListAsync();

            return Ok(submissions);
        }

        // Teacher: Grade a submission
        [HttpPost("{id}/grade")]
        [Authorize(Roles = "Teacher,Admin")]
        public async Task<IActionResult> GradeSubmission(Guid id, GradeSubmissionRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var submission = await _context.Submissions
                .Include(s => s.Assignment)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (submission == null)
            {
                return NotFound(new { message = "Submission not found." });
            }

            // Authorization: teacher must be the creator of assignment (or Admin)
            if (role == "Teacher" && submission.Assignment.TeacherId != userId)
            {
                return Forbid();
            }

            // Validation: marks must not exceed max marks of assignment
            if (request.Marks > submission.Assignment.MaxMarks)
            {
                return BadRequest(new { message = $"Marks cannot exceed the maximum allowed marks ({submission.Assignment.MaxMarks})." });
            }

            submission.Marks = request.Marks;
            submission.Feedback = request.Feedback;
            submission.Status = "Graded";
            submission.GradedAt = DateTime.UtcNow;

            _context.Entry(submission).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Submission graded successfully." });
        }

        private static SubmissionResponse MapToResponse(Submission s)
        {
            return new SubmissionResponse
            {
                Id = s.Id,
                AssignmentId = s.AssignmentId,
                AssignmentTitle = s.Assignment.Title,
                MaxMarks = s.Assignment.MaxMarks,
                Deadline = s.Assignment.Deadline,
                StudentId = s.StudentId,
                StudentName = s.Student.Name,
                StudentEmail = s.Student.Email,
                SubmittedContent = s.SubmittedContent,
                SubmittedAt = s.SubmittedAt,
                Status = s.Status,
                Marks = s.Marks,
                Feedback = s.Feedback,
                GradedAt = s.GradedAt,
                UpdatedAt = s.UpdatedAt
            };
        }
    }
}
