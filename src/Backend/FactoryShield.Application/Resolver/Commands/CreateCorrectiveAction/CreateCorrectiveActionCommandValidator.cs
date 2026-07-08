using FluentValidation;

namespace FactoryShield.Application.Resolver.Commands.CreateCorrectiveAction;

public sealed class CreateCorrectiveActionCommandValidator : AbstractValidator<CreateCorrectiveActionCommand>
{
    public CreateCorrectiveActionCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(50);

        RuleFor(x => x.Title)
            .NotEmpty().WithMessage("title is required.")
            .MaximumLength(255);

        RuleFor(x => x.OwnerId)
            .NotEmpty().WithMessage("ownerId is required.");

        RuleFor(x => x.Priority)
            .IsInEnum().WithMessage("priority must be a known severity value.");

        RuleFor(x => x.Description).MaximumLength(2000).When(x => x.Description is not null);
        RuleFor(x => x.VerificationMethod).MaximumLength(255).When(x => x.VerificationMethod is not null);

        RuleFor(x => x.EstimatedCost!)
            .GreaterThanOrEqualTo(0).WithMessage("estimatedCost cannot be negative.")
            .When(x => x.EstimatedCost.HasValue);

        RuleFor(x => x.DueAtUtc!)
            .GreaterThan(DateTime.UtcNow.AddMinutes(-1))
            .WithMessage("dueAtUtc must be in the future.")
            .When(x => x.DueAtUtc.HasValue);
    }
}