using FluentValidation;

namespace FactoryShield.Application.Resolver.Commands.SaveInvestigation;

public sealed class SaveInvestigationCommandValidator : AbstractValidator<SaveInvestigationCommand>
{
    public SaveInvestigationCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(50);

        RuleFor(x => x.Notes).MaximumLength(4000).When(x => x.Notes is not null);
        RuleFor(x => x.Findings).MaximumLength(4000).When(x => x.Findings is not null);
        RuleFor(x => x.ImmediateAction).MaximumLength(2000).When(x => x.ImmediateAction is not null);
        RuleFor(x => x.LessonsLearned).MaximumLength(2000).When(x => x.LessonsLearned is not null);
        RuleFor(x => x.RootCause).MaximumLength(2000).When(x => x.RootCause is not null);

        RuleFor(x => x.RiskLevel!)
            .IsInEnum().WithMessage("riskLevel must be a known severity value.")
            .When(x => x.RiskLevel.HasValue);

        RuleFor(x => x.TargetCompletionAtUtc)
            .GreaterThan(x => x.StartedAtUtc!.Value)
            .WithMessage("targetCompletionAtUtc must be after startedAtUtc.")
            .When(x => x.TargetCompletionAtUtc.HasValue && x.StartedAtUtc.HasValue);
    }
}