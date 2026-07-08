using FluentValidation;

namespace FactoryShield.Application.Common.Validators;

/// <summary>
/// Shared FluentValidation rules for the small set of string fields that recur
/// across incident lifecycle commands. Centralized so the rejection-reason,
/// escalation-reason, and resolution-note validators stay in lockstep.
/// </summary>
public static class ReasonRule
{
    public const int MaxLength = 2000;
    public const int MinLength = 3;

    /// <summary>
    /// Mandatory reason (e.g. reject, escalate). <paramref name="contextLabel"/>
    /// is the user-facing verb used in the validation message.
    /// </summary>
    public static IRuleBuilder<T, string> Required<T>(IRuleBuilder<T, string> rule, string contextLabel) =>
        rule
            .NotEmpty().WithMessage($"reason is required when {contextLabel} an incident.")
            .MinimumLength(MinLength).WithMessage($"reason must contain at least {MinLength} characters.")
            .MaximumLength(MaxLength).WithMessage($"reason must not exceed {MaxLength} characters.");

    /// <summary>Optional note (e.g. resolution note).</summary>
    public static IRuleBuilder<T, string?> Optional<T>(IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(MaxLength).When(x => x is not null);
}

public static class ReferenceRule
{
    public const int MaxLength = 50;

    public static IRuleBuilder<T, string> Required<T>(IRuleBuilder<T, string> rule) =>
        rule
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(MaxLength);
}