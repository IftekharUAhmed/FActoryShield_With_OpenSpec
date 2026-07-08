using FluentValidation;

namespace FactoryShield.Application.Approvals.Commands.ApproveApproval;

public sealed class ApproveApprovalCommandValidator : AbstractValidator<ApproveApprovalCommand>
{
    public ApproveApprovalCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(50);

        RuleFor(x => x.ResolverId)
            .NotEmpty().WithMessage("resolverId is required.");

        RuleFor(x => x.HandoffNote)
            .MaximumLength(2000)
            .When(x => x.HandoffNote is not null);
    }
}