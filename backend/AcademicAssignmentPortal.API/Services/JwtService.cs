using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using AcademicAssignmentPortal.API.Models;

namespace AcademicAssignmentPortal.API.Services
{
    public class JwtService : IJwtService
    {
        private readonly IConfiguration _configuration;

        public JwtService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public string GenerateToken(User user)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            
            var secret = _configuration["Jwt:Secret"] ?? "super_secret_key_that_is_long_enough_32_bytes";
            var issuer = _configuration["Jwt:Issuer"] ?? "AcademicAssignmentPortal";
            var audience = _configuration["Jwt:Audience"] ?? "AcademicAssignmentPortalClients";
            var expiryDaysStr = _configuration["Jwt:ExpiryInDays"] ?? "7";
            
            if (!double.TryParse(expiryDaysStr, out double expiryDays))
            {
                expiryDays = 7;
            }

            var key = Encoding.UTF8.GetBytes(secret);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.AddDays(expiryDays),
                Issuer = issuer,
                Audience = audience,
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }
    }
}
