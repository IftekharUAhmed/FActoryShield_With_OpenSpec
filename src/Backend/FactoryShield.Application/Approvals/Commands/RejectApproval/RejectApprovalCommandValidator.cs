using FactoryShield.Application.Common.Validators;
using FluentValidation;

namespace FactoryShield.Application.Approvals.Commands.RejectApproval;

public sealed class RejectApprovalCommandValidator : AbstractValidator<RejectApprovalCommand>
{
    public RejectApprovalCommandValidator()
    {
        ReferenceRule.Required(RuleFor(x => x.Reference));
        ReasonRule.Required(RuleFor(x => x.Reason), contextLabel: "rejecting");
    }
}