namespace SurgeryManagementSystem.Core.IServices;

public interface IEncryptionService
{
    string Encrypt(string plainText);
    string Decrypt(string cipherText);
}
