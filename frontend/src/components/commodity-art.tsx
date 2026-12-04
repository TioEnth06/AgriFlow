import { cn } from "@/lib/utils";

const PHOTOS = {
  coffee: {
    src: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1400&q=80",
    subject: "roasted coffee beans",
  },
  cocoa: {
    src: "https://images.unsplash.com/photo-1573710661345-610f790e1218?auto=format&fit=crop&w=1400&q=80",
    subject: "cocoa pods on the tree",
  },
  pepper: {
    src: "https://images.unsplash.com/photo-1641661548431-87172338d58c?auto=format&fit=crop&w=1400&q=80",
    subject: "dried black peppercorns",
  },
  corn: {
    src: "https://images.unsplash.com/photo-1559631526-5716df3cfacd?auto=format&fit=crop&w=1400&q=80",
    subject: "harvested corn cobs",
  },
  generic: {
    src: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80",
    subject: "farm field at sunrise",
  },
} as const;

export function CommodityArt({ commodity, className }: { commodity: string; className?: string }) {
  const photo = PHOTOS[commodityKind(commodity)];
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <img
        src={photo.src}
        alt={`${commodity}, ${photo.subject}`}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function commodityKind(commodity: string): keyof typeof PHOTOS {
  const name = commodity.toLowerCase();
  if (name.includes("coffee")) return "coffee";
  if (name.includes("cocoa") || name.includes("cacao")) return "cocoa";
  if (name.includes("pepper")) return "pepper";
  if (name.includes("corn")) return "corn";
  return "generic";
}
