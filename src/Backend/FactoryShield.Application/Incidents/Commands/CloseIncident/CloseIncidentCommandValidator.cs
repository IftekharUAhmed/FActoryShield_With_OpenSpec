using FactoryShield.Application.Common.Validators;
using FluentValidation;

namespace FactoryShield.Application.Incidents.Commands.CloseIncident;

public sealed class CloseIncidentCommandValidator : AbstractValidator<CloseIncidentCommand>
{
    public CloseIncidentCommandValidator()
    {
        ReferenceRule.Required(RuleFor(x => x.Reference));
        ReasonRule.Optional(RuleFor(x => x.ClosureNote));
    }
}
