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
    public class CoursesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CoursesController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<CourseResponse>>> GetCourses()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out Guid userId))
            {
                return Unauthorized();
            }

            IQueryable<Course> query = _context.Courses;

            if (role == "Teacher")
            {
                query = query.Where(c => c.CourseSubjects.Any(cs => cs.TeacherId == userId));
            }
            else if (role == "Student")
            {
                query = query.Where(c => c.Enrollments.Any(e => e.StudentId == userId));
            }

            var courses = await query
                .OrderBy(c => c.Code)
                .Select(c => new CourseResponse
                {
                    Id = c.Id,
                    Name = c.Name,
                    Code = c.Code,
                    Description = c.Description,
                    CreatedAt = c.CreatedAt,
                    StudentCount = c.Enrollments.Count,
                    SubjectCount = c.CourseSubjects.Count
                })
                .ToListAsync();

            return Ok(courses);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<CourseResponse>> GetCourse(Guid id)
        {
            var course = await _context.Courses
                .Include(c => c.Enrollments)
                .Include(c => c.CourseSubjects)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            // Role checks
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            if (Guid.TryParse(userIdStr, out Guid userId))
            {
                if (role == "Teacher" && !course.CourseSubjects.Any(cs => cs.TeacherId == userId))
                {
                    return Forbid();
                }
                if (role == "Student" && !course.Enrollments.Any(e => e.StudentId == userId))
                {
                    return Forbid();
                }
            }

            return Ok(new CourseResponse
            {
                Id = course.Id,
                Name = course.Name,
                Code = course.Code,
                Description = course.Description,
                CreatedAt = course.CreatedAt,
                StudentCount = course.Enrollments.Count,
                SubjectCount = course.CourseSubjects.Count
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<CourseResponse>> CreateCourse(CourseRequest request)
        {
            if (await _context.Courses.AnyAsync(c => c.Code.ToLower() == request.Code.ToLower()))
            {
                return BadRequest(new { message = "Course code already exists." });
            }

            var course = new Course
            {
                Name = request.Name,
                Code = request.Code.ToUpper(),
                Description = request.Description
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCourse), new { id = course.Id }, new CourseResponse
            {
                Id = course.Id,
                Name = course.Name,
                Code = course.Code,
                Description = course.Description,
                CreatedAt = course.CreatedAt
            });
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateCourse(Guid id, CourseRequest request)
        {
            var course = await _context.Courses.FindAsync(id);
            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            if (await _context.Courses.AnyAsync(c => c.Code.ToLower() == request.Code.ToLower() && c.Id != id))
            {
                return BadRequest(new { message = "Course code already exists." });
            }

            course.Name = request.Name;
            course.Code = request.Code.ToUpper();
            course.Description = request.Description;

            _context.Entry(course).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCourse(Guid id)
        {
            var course = await _context.Courses.FindAsync(id);
            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            _context.Courses.Remove(course);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpPost("{courseId}/enroll")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> EnrollStudent(Guid courseId, EnrollmentRequest request)
        {
            var course = await _context.Courses.FindAsync(courseId);
            if (course == null)
            {
                return NotFound(new { message = "Course not found." });
            }

            var student = await _context.Users.FindAsync(request.StudentId);
            if (student == null || student.Role != "Student")
            {
                return BadRequest(new { message = "Invalid student ID." });
            }

            if (await _context.Enrollments.AnyAsync(e => e.CourseId == courseId && e.StudentId == request.StudentId))
            {
                return BadRequest(new { message = "Student is already enrolled in this course." });
            }

            var enrollment = new Enrollment
            {
                CourseId = courseId,
                StudentId = request.StudentId
            };

            _context.Enrollments.Add(enrollment);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Student enrolled successfully." });
        }

        [HttpPost("{courseId}/unenroll/{studentId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UnenrollStudent(Guid courseId, Guid studentId)
        {
            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.CourseId == courseId && e.StudentId == studentId);

            if (enrollment == null)
            {
                return NotFound(new { message = "Enrollment not found." });
            }

            _context.Enrollments.Remove(enrollment);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("{courseId}/students")]
        [Authorize(Roles = "Admin,Teacher")]
        public async Task<ActionResult<IEnumerable<EnrolledStudentResponse>>> GetEnrolledStudents(Guid courseId)
        {
            // Verify access if Teacher
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (role == "Teacher" && Guid.TryParse(userIdStr, out Guid userId))
            {
                var isAssigned = await _context.CourseSubjects.AnyAsync(cs => cs.CourseId == courseId && cs.TeacherId == userId);
                if (!isAssigned)
                {
                    return Forbid();
                }
            }

            var students = await _context.Enrollments
                .Where(e => e.CourseId == courseId)
                .Select(e => new EnrolledStudentResponse
                {
                    EnrollmentId = e.Id,
                    StudentId = e.StudentId,
                    Name = e.Student.Name,
                    Email = e.Student.Email,
                    EnrolledAt = e.EnrolledAt
                })
                .OrderBy(s => s.Name)
                .ToListAsync();

            return Ok(students);
        }
    }
}
