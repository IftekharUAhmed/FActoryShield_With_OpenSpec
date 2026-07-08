using FactoryShield.Domain.Enums;
using FluentValidation;

namespace FactoryShield.Application.Incidents.Commands.CreateIncident;

public sealed class CreateIncidentCommandValidator : AbstractValidator<CreateIncidentCommand>
{
    public CreateIncidentCommandValidator()
    {
        RuleFor(x => x.FactoryId)
            .NotEmpty().WithMessage("factoryId is required.");

        RuleFor(x => x.Category)
            .IsInEnum().WithMessage("category must be a known incident category.");

        RuleFor(x => x.Severity)
            .IsInEnum().WithMessage("severity must be a known severity level.");

        RuleFor(x => x.Description)
            .NotEmpty().WithMessage("description is required.")
            .MaximumLength(4000);

        RuleFor(x => x.ObservedAtUtc)
            .NotEqual(default(DateTime))
            .WithMessage("observedAtUtc is required.");

        RuleFor(x => x.LocationText)
            .MaximumLength(500);

        RuleFor(x => x.AffectedPersonReference)
            .MaximumLength(255);

        RuleFor(x => x.IdempotencyKey)
            .MaximumLength(100);
    }
}
