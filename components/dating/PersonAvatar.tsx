import Image from "next/image";

type PersonAvatarProps = {
  src: string;
  alt: string;
  size?: number;
  ring?: boolean;
  className?: string;
};

export function PersonAvatar({
  src,
  alt,
  size = 44,
  ring,
  className = "",
}: PersonAvatarProps) {
  const dim = `${size}px`;
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-[#fafafa] ${ring ? "ring-2 ring-white ring-offset-2 ring-offset-transparent" : ""} ${className}`}
      style={{ width: dim, height: dim }}
    >
      <Image alt={alt} className="object-cover" fill sizes={dim} src={src} />
    </div>
  );
}
