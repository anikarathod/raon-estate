
import { supabase } from "@/lib/supabase";

export default async function AnnouncementBar() {
  const { data, error } = await supabase
    .from("homepage_settings")
    .select("announcement_text, announcement_active")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data || !data.announcement_active) {
    return null;
  }

  const announcement = data.announcement_text?.trim();

  if (!announcement) {
    return null;
  }

  return (
    <aside
      aria-label="Website announcement"
      className="relative w-full bg-[#1D1945] px-4 py-3 text-white"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3">

        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[#F2D927]"
          aria-hidden="true"
        >
          <path d="m3 11 18-5v12L3 14v-3Z" />
          <path d="m7 15 2 6h4l-2-5" />
        </svg>

        <p className="break-words text-center text-xs font-medium leading-relaxed tracking-wide sm:text-sm">
          {announcement}
        </p>

      </div>

      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 flex h-[2px] w-full"
      >
        <span className="w-1/4 bg-[#FF0808]" />
        <span className="w-2/4 bg-[#12B51C]" />
        <span className="w-1/4 bg-[#F2D927]" />
      </div>
    </aside>
  );
}
