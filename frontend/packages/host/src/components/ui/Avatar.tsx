export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';

/** Photo, or the initials on the tenant colour when there is none. */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className: string }) {
  return src ? (
    <img src={src} alt={name} className={`object-cover ${className}`} />
  ) : (
    <span className={`flex items-center justify-center bg-gradient-to-br from-primary to-secondary font-bold text-white ${className}`}>{initials(name)}</span>
  );
}
