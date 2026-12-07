export function SettingsSection({ id, title, description, children, tone }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-24 rounded-xl border bg-surface ${tone === 'danger' ? 'border-issue-line' : 'border-line'}`}
    >
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <h2 id={`${id}-title`} className={`text-[15px] font-semibold ${tone === 'danger' ? 'text-issue-ink' : 'text-ink'}`}>
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-subtle">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SettingsRow({ title, description, htmlFor, children }) {
  const Title = htmlFor ? 'label' : 'p';
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="max-w-xl">
        <Title htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {title}
        </Title>
        {description && <p className="mt-0.5 text-sm leading-relaxed text-subtle">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
