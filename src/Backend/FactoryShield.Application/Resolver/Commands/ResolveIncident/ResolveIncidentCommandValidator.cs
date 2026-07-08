using FactoryShield.Application.Common.Validators;
using FluentValidation;

namespace FactoryShield.Application.Resolver.Commands.ResolveIncident;

public sealed class ResolveIncidentCommandValidator : AbstractValidator<ResolveIncidentCommand>
{
    public ResolveIncidentCommandValidator()
    {
        ReferenceRule.Required(RuleFor(x => x.Reference));
        ReasonRule.Optional(RuleFor(x => x.ResolutionNote));
    }
}