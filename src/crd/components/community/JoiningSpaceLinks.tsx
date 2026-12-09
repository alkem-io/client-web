export function JoiningSpaceLinks({
  label,
  spaces,
}: {
  label: string;
  spaces: readonly { displayName: string; url: string }[];
}) {
  if (spaces.length === 0) return null;
  return (
    <p className="mt-1 text-caption text-muted-foreground">
      {label}{' '}
      {spaces.map(({ displayName, url }, index) => (
        <span key={url}>
          {index > 0 && ', '}
          <a href={url} className="underline">
            {displayName}
          </a>
        </span>
      ))}
    </p>
  );
}
