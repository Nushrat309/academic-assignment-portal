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
    public class AssignmentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AssignmentsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<AssignmentResponse>>> GetAssignments([FromQuery] Guid? courseSubjectId)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            IQueryable<Assignment> query = _context.Assignments
                .Include(a => a.CourseSubject)
                    .ThenInclude(cs => cs.Course)
                .Include(a => a.CourseSubject)
                    .ThenInclude(cs => cs.Subject)
                .Include(a => a.Teacher);

            if (courseSubjectId.HasValue)
            {
                query = query.Where(a => a.CourseSubjectId == courseSubjectId.Value);
            }

            if (role == "Student")
            {
                // Students can only see published assignments for courses they are enrolled in
                var enrolledCourseIds = await _context.Enrollments
                    .Where(e => e.StudentId == userId)
                    .Select(e => e.CourseId)
                    .ToListAsync();

                query = query.Where(a => a.Status == "Published" && enrolledCourseIds.Contains(a.CourseSubject.CourseId));
            }
            else if (role == "Teacher")
            {
                // Teachers can see their own assignments
                query = query.Where(a => a.TeacherId == userId);
            }
            // Admin sees all

            var assignments = await query
                .OrderByDescending(a => a.Deadline)
                .Select(a => new AssignmentResponse
                {
                    Id = a.Id,
                    Title = a.Title,
                    Description = a.Description,
                    Deadline = a.Deadline,
                    MaxMarks = a.MaxMarks,
                    Status = a.Status,
                    CourseSubjectId = a.CourseSubjectId,
                    CourseId = a.CourseSubject.CourseId,
                    CourseName = a.CourseSubject.Course.Name,
                    SubjectId = a.CourseSubject.SubjectId,
                    SubjectName = a.CourseSubject.Subject.Name,
                    TeacherId = a.TeacherId,
                    TeacherName = a.Teacher.Name,
                    CreatedAt = a.CreatedAt,
                    SubmissionsCount = a.Submissions.Count
                })
                .ToListAsync();

            return Ok(assignments);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<AssignmentResponse>> GetAssignment(Guid id)
        {
            var assignment = await _context.Assignments
                .Include(a => a.CourseSubject)
                    .ThenInclude(cs => cs.Course)
                .Include(a => a.CourseSubject)
                    .ThenInclude(cs => cs.Subject)
                .Include(a => a.Teacher)
                .Include(a => a.Submissions)
                .FirstOrDefaultAsync(a => a.Id == id);

            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            // Role access check
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (Guid.TryParse(userIdStr, out Guid userId))
            {
                if (role == "Student")
                {
                    if (assignment.Status != "Published")
                    {
                        return Forbid();
                    }

                    var isEnrolled = await _context.Enrollments
                        .AnyAsync(e => e.StudentId == userId && e.CourseId == assignment.CourseSubject.CourseId);
                    if (!isEnrolled)
                    {
                        return Forbid();
                    }
                }
                else if (role == "Teacher" && assignment.TeacherId != userId)
                {
                    return Forbid();
                }
            }

            return Ok(new AssignmentResponse
            {
                Id = assignment.Id,
                Title = assignment.Title,
                Description = assignment.Description,
                Deadline = assignment.Deadline,
                MaxMarks = assignment.MaxMarks,
                Status = assignment.Status,
                CourseSubjectId = assignment.CourseSubjectId,
                CourseId = assignment.CourseSubject.CourseId,
                CourseName = assignment.CourseSubject.Course.Name,
                SubjectId = assignment.CourseSubject.SubjectId,
                SubjectName = assignment.CourseSubject.Subject.Name,
                TeacherId = assignment.TeacherId,
                TeacherName = assignment.Teacher.Name,
                CreatedAt = assignment.CreatedAt,
                SubmissionsCount = assignment.Submissions.Count
            });
        }

        [HttpPost]
        [Authorize(Roles = "Teacher")]
        public async Task<ActionResult<AssignmentResponse>> CreateAssignment(AssignmentRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            // Check if teacher is assigned to this course subject
            var courseSubject = await _context.CourseSubjects
                .Include(cs => cs.Course)
                .Include(cs => cs.Subject)
                .FirstOrDefaultAsync(cs => cs.Id == request.CourseSubjectId && cs.TeacherId == userId);

            if (courseSubject == null)
            {
                return BadRequest(new { message = "You are not assigned as the teacher for this subject and course." });
            }

            // Validation: deadline must be in the future if publishing
            if (request.Status == "Published" && request.Deadline <= DateTime.UtcNow)
            {
                return BadRequest(new { message = "The deadline for a published assignment must be in the future." });
            }

            var assignment = new Assignment
            {
                Title = request.Title,
                Description = request.Description,
                Deadline = DateTime.SpecifyKind(request.Deadline, DateTimeKind.Utc),
                MaxMarks = request.MaxMarks,
                Status = request.Status,
                CourseSubjectId = request.CourseSubjectId,
                TeacherId = userId
            };

            _context.Assignments.Add(assignment);
            await _context.SaveChangesAsync();

            var teacherName = User.FindFirst(ClaimTypes.Name)?.Value ?? "Unknown";

            return CreatedAtAction(nameof(GetAssignment), new { id = assignment.Id }, new AssignmentResponse
            {
                Id = assignment.Id,
                Title = assignment.Title,
                Description = assignment.Description,
                Deadline = assignment.Deadline,
                MaxMarks = assignment.MaxMarks,
                Status = assignment.Status,
                CourseSubjectId = assignment.CourseSubjectId,
                CourseId = courseSubject.CourseId,
                CourseName = courseSubject.Course.Name,
                SubjectId = courseSubject.SubjectId,
                SubjectName = courseSubject.Subject.Name,
                TeacherId = userId,
                TeacherName = teacherName,
                CreatedAt = assignment.CreatedAt,
                SubmissionsCount = 0
            });
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Teacher")]
        public async Task<IActionResult> UpdateAssignment(Guid id, AssignmentRequest request)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var assignment = await _context.Assignments.FindAsync(id);
            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            // Enforce that only the creator teacher can modify
            if (assignment.TeacherId != userId)
            {
                return Forbid();
            }

            // Validation: deadline in future if publishing
            if (request.Status == "Published" && request.Deadline <= DateTime.UtcNow)
            {
                return BadRequest(new { message = "The deadline for a published assignment must be in the future." });
            }

            assignment.Title = request.Title;
            assignment.Description = request.Description;
            assignment.Deadline = DateTime.SpecifyKind(request.Deadline, DateTimeKind.Utc);
            assignment.MaxMarks = request.MaxMarks;
            assignment.Status = request.Status;

            _context.Entry(assignment).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Teacher")]
        public async Task<IActionResult> DeleteAssignment(Guid id)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            var assignment = await _context.Assignments.FindAsync(id);
            if (assignment == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            if (assignment.TeacherId != userId)
            {
                return Forbid();
            }

            _context.Assignments.Remove(assignment);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
