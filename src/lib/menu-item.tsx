
import Image from "next/image";
import { Plus } from "lucide-react";
import {
  dishDetails,
  formatPrice,
  isVegetarian,
  type MenuItem,
} from "./menu-data";

type Props = {
  item: MenuItem;
  index: number;
  onSelect: () => void;
  onAdd: () => void;
};

const CROPS = [
  "50% 40%",
  "18% 62%",
  "82% 48%",
  "36% 22%",
  "66% 78%",
];

const spiceLevel = (spice?: string) => {
  const s = spice?.toLowerCase() ?? "";

  if (!s) return 0;
  if (s.includes("hot")) return 3;
  return s.includes("medium") ? 2 : 1;
};

function DietMark({ veg }: { veg: boolean }) {
  return (
    <span
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      title={veg ? "Vegetarian" : "Non-vegetarian"}
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
        veg ? "border-emerald-600" : "border-red-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          veg ? "bg-emerald-600" : "bg-red-600"
        }`}
      />
    </span>
  );
}

export default function MenuItemRow({
  item,
  index,
  onSelect,
  onAdd,
}: Props) {
  const flip = index % 2 === 1;

  const photo =
    (item as MenuItem & { image?: string }).image ??
    "/kitchen.png";

  const details = dishDetails[item.name];
  const level = spiceLevel(details?.spice);
  const vegetarian = isVegetarian(item.name);

  return (
    <li className="relative flex min-h-[8.5rem] flex-1 items-center py-1">
      <div
        className={`group/dish relative flex h-full w-full items-center ${
          flip ? "flex-row-reverse" : ""
        }`}
      >
        {/* Food photograph */}
        <button
          type="button"
          onClick={onSelect}
          aria-label={`View details for ${item.name}`}
          className="relative z-20 aspect-square h-[92%] max-h-full shrink-0 overflow-hidden rounded-full border-[3px] border-[#C7AD78]/80 bg-[#102D29] shadow-[0_8px_24px_rgba(13,13,11,0.25)] transition-transform duration-500 group-hover/dish:scale-[1.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7AD78]"
        >
          <Image
            src={photo}
            alt=""
            fill
            sizes="(max-width: 768px) 120px, 200px"
            className="object-cover transition-transform duration-700 group-hover/dish:scale-110"
            style={{
              objectPosition: CROPS[index % CROPS.length],
            }}
          />

          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/10"
          />
        </button>

        {/* Dish information panel */}
        <div
          className={`relative z-10 flex h-[82%] min-w-0 flex-1 flex-col justify-between border border-[#C7AD78]/20 bg-[#163A34] py-3.5 shadow-[0_8px_20px_rgba(13,13,11,0.18)] transition-colors duration-300 group-hover/dish:border-[#C7AD78]/50 ${
            flip
              ? "-mr-7 pl-4 pr-10 sm:-mr-9 sm:pl-5 sm:pr-12"
              : "-ml-7 pl-10 pr-4 sm:-ml-9 sm:pl-12 sm:pr-5"
          }`}
        >
          {/* Dish name and description */}
          <div className="min-w-0">
            <button
              type="button"
              onClick={onSelect}
              aria-label={`View details for ${item.name}`}
              className="group/title flex w-full items-start gap-2 text-left"
            >
              <span
                aria-hidden
                className="mt-[0.55em] shrink-0 text-[7px] text-[#C7AD78]"
              >
                ◆
              </span>

              <h4 className="font-display text-[clamp(1rem,1.65vw,1.45rem)] font-medium leading-[1.08] text-[#F4EBDD] transition-colors group-hover/title:text-[#D6BD8B]">
                {item.name}
              </h4>
            </button>

            <p className="mt-2 line-clamp-2 pl-3.5 font-sans text-[clamp(0.65rem,0.85vw,0.78rem)] leading-[1.5] text-[#F4EBDD]/65">
              {item.description}
            </p>
          </div>

          {/* Dish metadata and price */}
          <div className="mt-3 flex min-w-0 items-end justify-between gap-2 pl-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DietMark veg={vegetarian} />

                {level > 0 && (
                  <span
                    role="img"
                    aria-label={`Spice level ${level} of 3`}
                    className="flex items-center gap-[3px]"
                  >
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 w-1.5 rounded-full ${
                          n <= level
                            ? "bg-[#C7AD78]"
                            : "bg-[#F4EBDD]/20"
                        }`}
                      />
                    ))}
                  </span>
                )}
              </div>

              <p className="font-display mt-1.5 text-lg leading-none text-[#D6BD8B] sm:text-xl">
                {formatPrice(item.price)}
              </p>
            </div>

            {/* Add to cart */}
            <button
              type="button"
              onClick={onAdd}
              aria-label={`Add ${item.name} to cart`}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 border border-[#C7AD78]/45 px-2.5 font-sans text-[9px] uppercase tracking-[0.14em] text-[#D6BD8B] transition-all duration-300 hover:border-[#C7AD78] hover:bg-[#C7AD78] hover:text-[#102D29] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7AD78]"
            >
              <Plus className="h-3 w-3" />
              <span>Add</span>
            </button>
          </div>

          {/* Subtle panel accent */}
          <span
            aria-hidden
            className={`pointer-events-none absolute top-0 h-full w-px bg-gradient-to-b from-transparent via-[#C7AD78]/25 to-transparent ${
              flip ? "right-0" : "left-0"
            }`}
          />
        </div>
      </div>
    </li>
  );
}
