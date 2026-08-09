using AcademicAssignmentPortal.API.Models;

namespace AcademicAssignmentPortal.API.Services
{
    public interface IJwtService
    {
        string GenerateToken(User user);
    }
}
