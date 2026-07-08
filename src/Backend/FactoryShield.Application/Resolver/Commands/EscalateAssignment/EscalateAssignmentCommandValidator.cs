using FactoryShield.Application.Common.Validators;
using FluentValidation;

namespace FactoryShield.Application.Resolver.Commands.EscalateAssignment;

public sealed class EscalateAssignmentCommandValidator : AbstractValidator<EscalateAssignmentCommand>
{
    public EscalateAssignmentCommandValidator()
    {
        ReferenceRule.Required(RuleFor(x => x.Reference));
        ReasonRule.Required(RuleFor(x => x.Reason), contextLabel: "escalating");
    }
}