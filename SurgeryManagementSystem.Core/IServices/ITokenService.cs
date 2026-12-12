using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Shared.DTOs.Auth;

namespace SurgeryManagementSystem.Core.IServices;

public interface ITokenService
{
    AccessTokenResult GenerateAccessToken(User user);
    RefreshTokenResult GenerateRefreshToken();
}
