using FluentValidation;

namespace FactoryShield.Application.Auth.Commands.DemoLogin;

public sealed class DemoLoginCommandValidator : AbstractValidator<DemoLoginCommand>
{
    public DemoLoginCommandValidator()
    {
        RuleFor(x => x.Username)
            .NotEmpty().WithMessage("username is required.")
            .MaximumLength(100);

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("password is required.")
            .MinimumLength(4).WithMessage("password must be at least 4 characters.")
            .MaximumLength(200);
    }
}
