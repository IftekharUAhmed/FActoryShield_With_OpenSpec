using FactoryShield.Domain.Enums;
using FluentValidation;

namespace FactoryShield.Application.Incidents.Comments.AddComment;

/// <summary>
/// Validation for <see cref="AddCommentCommand"/>. Mirrors the PRD §10.3
/// rules:
///   - Body is required and capped at 4000 chars (matches the column width).
///   - Visibility must be a defined <see cref="CommentVisibility"/> value.
///   - Reference is required so the handler can resolve the incident id.
/// </summary>
public sealed class AddCommentCommandValidator : AbstractValidator<AddCommentCommand>
{
    public AddCommentCommandValidator()
    {
        RuleFor(x => x.Reference)
            .NotEmpty().WithMessage("reference is required.")
            .MaximumLength(64);

        RuleFor(x => x.Body)
            .NotEmpty().WithMessage("body is required.")
            .MaximumLength(4000)
                .WithMessage("body must be 4000 characters or fewer.");

        RuleFor(x => x.Visibility)
            .IsInEnum().WithMessage("visibility must be a known comment scope.");
    }
}