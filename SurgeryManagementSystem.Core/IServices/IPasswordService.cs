namespace SurgeryManagementSystem.Core.IServices;

public interface IPasswordService
{
    string Hash(string password);
    bool Verify(string password, string hash);
    bool NeedsRehash(string hash);
}
