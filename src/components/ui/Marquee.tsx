export function Marquee({ items }: { items: string[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden py-6 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max animate-marquee gap-12">
        {doubled.map((item, index) => (
          <span key={index} className="whitespace-nowrap font-display text-lg font-semibold tracking-wide text-white/35">
            <span className="mr-12 text-lime">✦</span>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
