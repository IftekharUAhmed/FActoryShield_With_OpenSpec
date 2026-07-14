using FluentValidation;

namespace FactoryShield.Application.Incidents.Disputes.CreateDispute;

/// <summary>
/// Validation for <see cref="CreateDisputeCommand"/>. Reason is required
/// and capped at 4000 chars (matches the column width).
/// </summary>
public sealed class CreateDisputeCommandValidator : AbstractValidator<CreateDisputeCommand>
{
    public CreateDisputeCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(64);

        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("reason is required.")
            .MaximumLength(4000)
                .WithMessage("reason must be 4000 characters or fewer.");

        RuleFor(x => x.Target)
            .IsInEnum().WithMessage("target must be a known dispute target.");
    }
}