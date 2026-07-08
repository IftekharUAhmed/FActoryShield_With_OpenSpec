using FluentValidation;

namespace FactoryShield.Application.Approvals.Commands.ClaimApproval;

public sealed class ClaimApprovalCommandValidator : AbstractValidator<ClaimApprovalCommand>
{
    public ClaimApprovalCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(50);
    }
}