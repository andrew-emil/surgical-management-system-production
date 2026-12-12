namespace SurgeryManagementSystem.Core.Enums;

public enum AccountStatus
{
    Pending,
    Active,
    Inactive,
    Suspended,
    Rejected
}

public enum SecurityTokenPurpose
{
    AccountActivation,
    TwoFactorOtp,
    PasswordReset,
    EmailChange
}

public enum RefreshTokenRevocationReason
{
    Rotated,
    UserLogout,
    PasswordChanged,
    ReuseDetected,
    AdminRevoked,
    AccountDeactivated,
    Expired
}

public enum InstitutionType
{
    Hospital,
    Clinic,
    ResearchCenter,
    University,
    MedicalSchool,
    PrivatePractice
}

/// <summary>
/// Replaces legacy SURGERY_TYPE (PS, AS, PI, O) with an explicit supervision category.
/// </summary>
public enum SupervisionCategory
{
    Supervised,
    Assistance,
    Independent,
    Observation
}

/// <summary>
/// Replaces legacy STATUS, separating Scheduled from InProgress.
/// </summary>
public enum SurgeryStatus
{
    Scheduled,
    InProgress,
    Completed,
    Cancelled
}

public enum ParticipationStatus
{
    Invited,
    PendingApproval,
    Approved,
    Declined,
    Removed
}

/// <summary>
/// Separates consultant rejection from trainee self-cancellation.
/// </summary>
public enum ParticipationRequestStatus
{
    Pending,
    Approved,
    Rejected,
    Cancelled
}

public enum SurgicalOutcome
{
    Success,
    Failure,
    ComplicatedRecovery
}

public enum DischargeStatus
{
    UnderObservation,
    Discharged,
    Transferred,
    Deceased
}

public enum NotificationType
{
    SurgeryInvite,
    ParticipationRequest,
    ParticipationDecision,
    ScheduleUpdate,
    AccountRegistration,
    RoleUpdate
}

public enum AuditAction
{
    Login,
    LoginFailed,
    Logout,
    TokenRefreshed,
    TokenReuseDetected,
    Signup,
    VerifyOtp,
    PasswordReset,
    Insert,
    Update,
    Delete,
    Approve,
    Reject,
    Export,
    DailyCleanup
}
