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
    public class SubjectsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SubjectsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<SubjectResponse>>> GetSubjects()
        {
            var subjects = await _context.Subjects
                .OrderBy(s => s.Code)
                .Select(s => new SubjectResponse
                {
                    Id = s.Id,
                    Name = s.Name,
                    Code = s.Code,
                    Description = s.Description,
                    CreatedAt = s.CreatedAt
                })
                .ToListAsync();

            return Ok(subjects);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<SubjectResponse>> GetSubject(Guid id)
        {
            var subject = await _context.Subjects.FindAsync(id);
            if (subject == null)
            {
                return NotFound(new { message = "Subject not found." });
            }

            return Ok(new SubjectResponse
            {
                Id = subject.Id,
                Name = subject.Name,
                Code = subject.Code,
                Description = subject.Description,
                CreatedAt = subject.CreatedAt
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<SubjectResponse>> CreateSubject(SubjectRequest request)
        {
            if (await _context.Subjects.AnyAsync(s => s.Code.ToLower() == request.Code.ToLower()))
            {
                return BadRequest(new { message = "Subject code already exists." });
            }

            var subject = new Subject
            {
                Name = request.Name,
                Code = request.Code.ToUpper(),
                Description = request.Description
            };

            _context.Subjects.Add(subject);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSubject), new { id = subject.Id }, new SubjectResponse
            {
                Id = subject.Id,
                Name = subject.Name,
                Code = subject.Code,
                Description = subject.Description,
                CreatedAt = subject.CreatedAt
            });
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateSubject(Guid id, SubjectRequest request)
        {
            var subject = await _context.Subjects.FindAsync(id);
            if (subject == null)
            {
                return NotFound(new { message = "Subject not found." });
            }

            if (await _context.Subjects.AnyAsync(s => s.Code.ToLower() == request.Code.ToLower() && s.Id != id))
            {
                return BadRequest(new { message = "Subject code already exists." });
            }

            subject.Name = request.Name;
            subject.Code = request.Code.ToUpper();
            subject.Description = request.Description;

            _context.Entry(subject).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteSubject(Guid id)
        {
            var subject = await _context.Subjects.FindAsync(id);
            if (subject == null)
            {
                return NotFound(new { message = "Subject not found." });
            }

            _context.Subjects.Remove(subject);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpPost("assign")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<CourseSubjectResponse>> AssignSubject(AssignSubjectRequest request)
        {
            var course = await _context.Courses.FindAsync(request.CourseId);
            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            var subject = await _context.Subjects.FindAsync(request.SubjectId);
            if (subject == null)
            {
                return NotFound(new { message = "Subject not found." });
            }

            if (request.TeacherId.HasValue)
            {
                var teacher = await _context.Users.FindAsync(request.TeacherId.Value);
                if (teacher == null || teacher.Role != "Teacher")
                {
                    return BadRequest(new { message = "Invalid teacher ID." });
                }
            }

            var existingLink = await _context.CourseSubjects
                .FirstOrDefaultAsync(cs => cs.CourseId == request.CourseId && cs.SubjectId == request.SubjectId);

            if (existingLink != null)
            {
                // Update teacher
                existingLink.TeacherId = request.TeacherId;
                _context.Entry(existingLink).State = EntityState.Modified;
                await _context.SaveChangesAsync();

                var teacherName = request.TeacherId.HasValue 
                    ? (await _context.Users.FindAsync(request.TeacherId.Value))?.Name 
                    : null;

                return Ok(new CourseSubjectResponse
                {
                    CourseSubjectId = existingLink.Id,
                    CourseId = existingLink.CourseId,
                    CourseName = course.Name,
                    SubjectId = existingLink.SubjectId,
                    SubjectName = subject.Name,
                    SubjectCode = subject.Code,
                    TeacherId = existingLink.TeacherId,
                    TeacherName = teacherName
                });
            }

            var courseSubject = new CourseSubject
            {
                CourseId = request.CourseId,
                SubjectId = request.SubjectId,
                TeacherId = request.TeacherId
            };

            _context.CourseSubjects.Add(courseSubject);
            await _context.SaveChangesAsync();

            var teacherEntity = request.TeacherId.HasValue 
                ? await _context.Users.FindAsync(request.TeacherId.Value) 
                : null;

            return Ok(new CourseSubjectResponse
            {
                CourseSubjectId = courseSubject.Id,
                CourseId = courseSubject.CourseId,
                CourseName = course.Name,
                SubjectId = courseSubject.SubjectId,
                SubjectName = subject.Name,
                SubjectCode = subject.Code,
                TeacherId = courseSubject.TeacherId,
                TeacherName = teacherEntity?.Name
            });
        }

        [HttpDelete("assign/{courseSubjectId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RemoveAssignment(Guid courseSubjectId)
        {
            var courseSubject = await _context.CourseSubjects.FindAsync(courseSubjectId);
            if (courseSubject == null)
            {
                return NotFound(new { message = "Assignment not found." });
            }

            _context.CourseSubjects.Remove(courseSubject);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("assignments")]
        public async Task<ActionResult<IEnumerable<CourseSubjectResponse>>> GetAssignments()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            IQueryable<CourseSubject> query = _context.CourseSubjects
                .Include(cs => cs.Course)
                .Include(cs => cs.Subject)
                .Include(cs => cs.Teacher);

            if (role == "Teacher")
            {
                query = query.Where(cs => cs.TeacherId == userId);
            }
            else if (role == "Student")
            {
                // Find subjects for the courses the student is enrolled in
                var enrolledCourseIds = await _context.Enrollments
                    .Where(e => e.StudentId == userId)
                    .Select(e => e.CourseId)
                    .ToListAsync();

                query = query.Where(cs => enrolledCourseIds.Contains(cs.CourseId));
            }

            var assignments = await query
                .OrderBy(cs => cs.Course.Code)
                .ThenBy(cs => cs.Subject.Code)
                .Select(cs => new CourseSubjectResponse
                {
                    CourseSubjectId = cs.Id,
                    CourseId = cs.CourseId,
                    CourseName = cs.Course.Name,
                    SubjectId = cs.SubjectId,
                    SubjectName = cs.Subject.Name,
                    SubjectCode = cs.Subject.Code,
                    TeacherId = cs.TeacherId,
                    TeacherName = cs.Teacher != null ? cs.Teacher.Name : "Unassigned"
                })
                .ToListAsync();

            return Ok(assignments);
        }
    }
}
