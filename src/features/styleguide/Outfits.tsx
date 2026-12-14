/**
 * Every outfit and item on the default player, at full size and at 52 px,
 * so you can check each one still reads when small.
 */
import { Avatar } from "@/features/avatar/Avatar";
import { DEFAULT_CONFIG, EXTRAS, HEADS, SHOES, TOPS } from "@/features/avatar/catalogue";
import { wearGear } from "@/features/careers/gear";

export type CareerLook = { id: string; name: string; colour: string; gear: Record<string, string> };

export function CareerOutfits({ careers }: { careers: CareerLook[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 min-[640px]:grid-cols-3 min-[900px]:grid-cols-4">
      {careers.map((c) => (
        <li key={c.id} className="rounded-card border border-line bg-panel p-3" style={{ borderTopColor: c.colour, borderTopWidth: 6 }}>
          <div className="flex items-end justify-center gap-3">
            <Avatar config={wearGear(DEFAULT_CONFIG, c.gear)} idle className="h-[200px] w-[100px]" label={`${c.name} outfit`} />
            <div className="grid gap-2">
              <Avatar config={wearGear(DEFAULT_CONFIG, c.gear)} className="h-[52px] w-[26px]" />
              <div className="h-[52px] w-[52px] overflow-hidden rounded-full bg-panel-2">
                <Avatar config={wearGear(DEFAULT_CONFIG, c.gear)} crop="head" className="h-full w-full" />
              </div>
            </div>
          </div>
          <p className="mt-2 text-center font-display text-lg">{c.name}</p>
        </li>
      ))}
    </ul>
  );
}

function Strip({ title, items, make }: { title: string; items: readonly string[]; make: (id: string) => Record<string, string> }) {
  return (
    <div>
      <h3 className="text-xl">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((id) => (
          <li key={id} className="flex w-[92px] flex-col items-center rounded-btn border border-line bg-panel p-2">
            <Avatar config={{ ...DEFAULT_CONFIG, ...make(id) }} className="h-[120px] w-[60px]" />
            <div className="h-[52px] w-[52px] overflow-hidden rounded-full bg-panel-2">
              <Avatar config={{ ...DEFAULT_CONFIG, ...make(id) }} crop="head" className="h-full w-full" />
            </div>
            <p className="mt-1 text-xs font-extrabold text-mute">{id}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AllItems() {
  return (
    <div className="grid gap-6">
      <Strip title="Tops" items={Object.keys(TOPS)} make={(top) => ({ top })} />
      <Strip title="Headgear" items={HEADS} make={(head) => ({ head })} />
      <Strip title="Extras" items={EXTRAS} make={(extra) => ({ extra })} />
      <Strip title="Shoes" items={Object.keys(SHOES)} make={(shoe) => ({ shoe })} />
    </div>
  );
}

export function Poses() {
  const look = { ...DEFAULT_CONFIG, top: "yaad", head: "cap", extra: "medal" };
  return (
    <ul className="flex flex-wrap gap-4">
      {(["stand", "celebrate", "think"] as const).map((pose) => (
        <li key={pose} className="flex flex-col items-center rounded-card border border-line bg-panel p-3">
          <Avatar config={look} pose={pose} idle className="h-[220px] w-[110px]" label={`Pose: ${pose}`} />
          <p className="font-extrabold text-mute">{pose}</p>
        </li>
      ))}
    </ul>
  );
}
