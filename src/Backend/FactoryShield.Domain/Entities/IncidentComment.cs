using FactoryShield.Domain.Enums;

namespace FactoryShield.Domain.Entities;

/// <summary>
/// Threaded comment attached to an incident. Per PRD §8.5 / §10.3 the
/// incident lifecycle requires a conversation surface with three visibility
/// scopes: Public (visible to the reporter), Internal (operations staff
/// chain — Approver / Resolver / Governance), and Restricted (Governance
/// only). The entity itself enforces the immutable append-only contract;
/// visibility is driven by the <see cref="CommentVisibility"/> enum.
///
/// Comments are NEVER modified or deleted once written — the append-only
/// timeline pattern from PRD §10.4 carries over to the discussion surface.
/// </summary>
public sealed class IncidentComment
{
    public Guid Id { get; private init; }

    public Guid IncidentId { get; private init; }
    public Incident Incident { get; private set; } = default!;

    public Guid AuthorId { get; private init; }
    public AppUser Author { get; private set; } = default!;

    /// <summary>
    /// The free-form body of the comment (markdown allowed, max 4000 chars).
    /// </summary>
    public string Body { get; private init; } = default!;

    /// <summary>
    /// Visibility scope — drives read-scope in the handler and the
    /// &lt;CommentAdded&gt; timeline event summary.
    /// </summary>
    public CommentVisibility Visibility { get; private init; }

    public DateTime CreatedAtUtc { get; private init; }

    /// <summary>
    /// Optional reference to the parent comment when replies are nested.
    /// Null for top-level thread entries.
    /// </summary>
    public Guid? ParentCommentId { get; private init; }
    public IncidentComment? ParentComment { get; private set; }

    private IncidentComment() { }

    public IncidentComment(
        Guid incidentId,
        Guid authorId,
        string body,
        CommentVisibility visibility,
        Guid? parentCommentId = null)
    {
        if (incidentId == Guid.Empty)
            throw new ArgumentException("IncidentId is required.", nameof(incidentId));
        if (authorId == Guid.Empty)
            throw new ArgumentException("AuthorId is required.", nameof(authorId));
        if (string.IsNullOrWhiteSpace(body))
            throw new ArgumentException("Comment body is required.", nameof(body));

        Id = Guid.NewGuid();
        IncidentId = incidentId;
        AuthorId = authorId;
        Body = body.Trim();
        Visibility = visibility;
        ParentCommentId = parentCommentId;
        CreatedAtUtc = DateTime.UtcNow;
    }
}
