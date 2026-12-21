type Props = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  loading?: "lazy" | "eager";
};

export default function SeriesFeaturedImage({
  src,
  alt,
  className = "",
  imageClassName = "",
  loading = "lazy",
}: Props) {
  return (
    <span className={`relative block h-full w-full overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55 blur-lg"
      />
      <span className="pointer-events-none absolute inset-0 bg-black/25" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        className={`relative h-full w-full object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.35)] ${imageClassName}`}
      />
    </span>
  );
}
