
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const ADMIN_UID = "66a86d97-2e73-4e76-ad7c-2f9fe91eea99";

const cities = [
  { name: "Hyderabad", value: "Hyderabad" },
  { name: "Goa", value: "Goa" },
  { name: "Bangalore", value: "Bengaluru" },
];

const platforms = [
  {
    value: "instagram",
    name: "Instagram",
    icon: "IG",
    color: "#E1306C",
    domains: ["instagram.com"],
  },
  {
    value: "facebook",
    name: "Facebook",
    icon: "f",
    color: "#1877F2",
    domains: ["facebook.com", "fb.com"],
  },
  {
    value: "linkedin",
    name: "LinkedIn",
    icon: "in",
    color: "#0A66C2",
    domains: ["linkedin.com"],
  },
  {
    value: "youtube",
    name: "YouTube",
    icon: "▶",
    color: "#FF0000",
    domains: ["youtube.com", "youtu.be"],
  },
  {
    value: "twitter",
    name: "X (Twitter)",
    icon: "𝕏",
    color: "#111111",
    domains: ["x.com", "twitter.com"],
  },
];

type SocialLink = {
  id: string;
  city: string;
  platform: string;
  url: string;
  is_active: boolean;
};

function isValidUrl(value: string, platform: string) {
  try {
    const url = new URL(value.trim());

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password
    ) {
      return false;
    }

    const config = platforms.find(
      (item) => item.value === platform
    );

    return (
      config?.domains.some(
        (domain) =>
          url.hostname === domain ||
          url.hostname.endsWith("." + domain)
      ) ?? false
    );
  } catch {
    return false;
  }
}

export default function SocialMediaAdmin() {
  const router = useRouter();

  const [links, setLinks] = useState<SocialLink[]>([]);
  const [city, setCity] = useState("Hyderabad");

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ========================================
  // CHECK ADMIN AND LOAD SOCIAL LINKS
  // ========================================

  useEffect(() => {
    async function initialize() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/admin");
          return;
        }

        if (user.id !== ADMIN_UID) {
          setError("You do not have administrator access.");
          return;
        }

        setAuthorized(true);

        const { data, error: fetchError } = await supabase
          .from("social_media_links")
          .select("id, city, platform, url, is_active")
          .order("city")
          .order("platform");

        if (fetchError) {
          throw fetchError;
        }

        setLinks(data ?? []);
      } catch (err) {
        console.error(err);
        setError("Unable to load social media accounts.");
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, [router]);

  // ========================================
  // UPDATE LOCAL FORM
  // ========================================

  function updateLink(
    id: string,
    changes: Partial<Pick<SocialLink, "url" | "is_active">>
  ) {
    setSuccess("");
    setError("");

    setLinks((previous) =>
      previous.map((link) =>
        link.id === id
          ? { ...link, ...changes }
          : link
      )
    );
  }

  // ========================================
  // REMOVE ACCOUNT
  // ========================================

  function removeLink(id: string) {
    updateLink(id, {
      url: "",
      is_active: false,
    });
  }

  // ========================================
  // SAVE ALL SOCIAL MEDIA ACCOUNTS
  // ========================================

  async function saveLinks() {
    if (saving || !authorized) return;

    setError("");
    setSuccess("");

    if (links.length !== 15) {
      setError(
        "Some account slots are missing. Check your Supabase table and admin permissions."
      );
      return;
    }

    for (const link of links) {
      const url = link.url.trim();

      if (url && !isValidUrl(url, link.platform)) {
        const platformName =
          platforms.find(
            (item) => item.value === link.platform
          )?.name ?? link.platform;

        const cityName =
          cities.find(
            (item) => item.value === link.city
          )?.name ?? link.city;

        setError(
          `Please enter a valid HTTPS ${platformName} URL for ${cityName}.`
        );

        setCity(link.city);
        return;
      }
    }

    setSaving(true);

    try {
      const cleanedLinks = links.map((link) => ({
        ...link,
        url: link.url.trim(),
        is_active:
          link.url.trim() !== "" && link.is_active,
      }));

      const results = await Promise.all(
        cleanedLinks.map(async (link) => {
          const { data, error } = await supabase
            .from("social_media_links")
            .update({
              url: link.url,
              is_active: link.is_active,
            })
            .eq("id", link.id)
            .select("id")
            .single();

          return { data, error };
        })
      );

      const failed = results.filter(
        (result) => result.error || !result.data
      );

      if (failed.length > 0) {
        console.error(failed);

        setError(
          `${failed.length} account(s) could not be saved. Some changes may already have been saved. Please retry.`
        );

        return;
      }

      setLinks(cleanedLinks);

      setSuccess(
        "All social media links saved successfully!"
      );
    } catch (err) {
      console.error(err);

      setError(
        "Unable to save all changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // STATISTICS
  // ========================================

  const totalAdded = links.filter(
    (link) => link.url.trim() !== ""
  ).length;

  const totalActive = links.filter(
    (link) =>
      link.is_active && link.url.trim() !== ""
  ).length;

  const selectedCity =
    cities.find((item) => item.value === city)?.name ??
    city;

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAFBFD]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#DCE1EB] border-t-[#087D23]" />

          <p className="text-sm text-[#687085]">
            Loading social media accounts...
          </p>
        </div>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-screen bg-[#FAFBFD] px-5 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#1D1945]">
          Access Restricted
        </h1>

        <p className="mt-4 text-[#687085]">
          {error || "Please sign in as an administrator."}
        </p>

        <Link
          href="/admin"
          className="mt-6 inline-block rounded-lg bg-[#1D1945] px-6 py-3 text-white"
        >
          Back to Admin
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAFBFD] px-5 py-10 text-[#1D1945] sm:px-8">

      <div className="mx-auto max-w-6xl">

        {/* BACK BUTTON */}

        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#087D23] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        {/* PAGE HEADER */}

        <div className="mb-8 rounded-2xl bg-[#1D1945] p-7 text-white sm:p-10">

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#F2D927]">
            RAON ESTATE ADMIN
          </p>

          <h1 className="font-serif text-3xl font-bold sm:text-4xl">
            Social Media Management
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
            Manage social media accounts for Hyderabad,
            Goa and Bangalore from one place.
          </p>

          <div className="mt-6 flex h-1 w-24 overflow-hidden rounded-full">
            <span className="w-1/4 bg-[#FF0808]" />
            <span className="w-2/4 bg-[#12B51C]" />
            <span className="w-1/4 bg-[#F2D927]" />
          </div>

        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {[
            {
              label: "Total Account Slots",
              value: 15,
              color: "#1D1945",
            },
            {
              label: "Accounts Added",
              value: totalAdded,
              color: "#087D23",
            },
            {
              label: "Active Accounts",
              value: totalActive,
              color: "#087D23",
            },
          ].map((stat) => (

            <div
              key={stat.label}
              className="rounded-xl border border-[#DCE1EB] bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-[#687085]">
                {stat.label}
              </p>

              <p
                className="mt-3 text-4xl font-bold"
                style={{ color: stat.color }}
              >
                {stat.value}
              </p>
            </div>

          ))}

        </div>

        {/* CITY TABS */}

        <div className="mb-6 grid grid-cols-3 gap-2 rounded-xl border border-[#DCE1EB] bg-white p-2">

          {cities.map((item) => {

            const count = links.filter(
              (link) =>
                link.city === item.value &&
                link.url.trim() !== ""
            ).length;

            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setCity(item.value)}
                disabled={saving}
                aria-pressed={city === item.value}
                className={`rounded-lg px-2 py-4 text-sm font-semibold transition-all sm:px-5 ${
                  city === item.value
                    ? "bg-[#1D1945] text-white shadow-md"
                    : "text-[#687085] hover:bg-[#EEF1F6]"
                }`}
              >
                {item.name}

                <span className="mt-1 block text-xs opacity-75">
                  {count}/5 Accounts
                </span>
              </button>
            );
          })}

        </div>

        {/* SOCIAL MEDIA FORM */}

        <section className="rounded-2xl border border-[#DCE1EB] bg-white p-5 shadow-sm sm:p-8">

          <div className="mb-8 border-b border-[#DCE1EB] pb-5">

            <h2 className="font-serif text-2xl font-bold">
              {selectedCity} Social Media Accounts
            </h2>

            <p className="mt-2 text-sm text-[#687085]">
              Enter your official profile links and enable
              the accounts you want visitors to access.
            </p>

          </div>

          <div className="space-y-5">

            {platforms.map((platform) => {

              const link = links.find(
                (item) =>
                  item.city === city &&
                  item.platform === platform.value
              );

              if (!link) {
                return (
                  <p
                    key={platform.value}
                    className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
                  >
                    Missing {platform.name} account slot.
                  </p>
                );
              }

              return (

                <article
                  key={link.id}
                  className="rounded-xl border border-[#DCE1EB] p-4 transition-colors hover:border-[#087D23] sm:p-6"
                >

                  {/* PLATFORM HEADER */}

                  <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold text-white"
                        style={{
                          backgroundColor: platform.color,
                        }}
                      >
                        {platform.icon}
                      </div>

                      <div>
                        <h3 className="font-bold">
                          {platform.name}
                        </h3>

                        <p className="mt-1 text-xs text-[#687085]">
                          {selectedCity} Account
                        </p>
                      </div>

                    </div>

                    {/* ACTIVE TOGGLE */}

                    <label className="flex cursor-pointer items-center gap-3">

                      <input
                        type="checkbox"
                        checked={link.is_active}
                        disabled={
                          saving || !link.url.trim()
                        }
                        onChange={(event) =>
                          updateLink(link.id, {
                            is_active:
                              event.target.checked,
                          })
                        }
                        className="h-5 w-5 accent-[#087D23]"
                      />

                      <span
                        className={`text-sm font-semibold ${
                          link.is_active
                            ? "text-[#087D23]"
                            : "text-[#687085]"
                        }`}
                      >
                        {link.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>

                    </label>

                  </div>

                  {/* ACCOUNT URL */}

                  <label
                    htmlFor={`social-${link.id}`}
                    className="mb-2 block text-sm font-medium"
                  >
                    Profile URL
                  </label>

                  <input
                    id={`social-${link.id}`}
                    type="url"
                    value={link.url}
                    disabled={saving}
                    placeholder={`https://www.${platform.domains[0]}/your-account`}
                    onChange={(event) =>
                      updateLink(link.id, {
                        url: event.target.value,
                        is_active:
                          event.target.value.trim() !== ""
                            ? link.is_active
                            : false,
                      })
                    }
                    className="w-full rounded-lg border border-[#DCE1EB] bg-[#FAFBFD] px-4 py-3 text-sm outline-none transition-colors focus:border-[#087D23] focus:ring-2 focus:ring-[#087D23]/15"
                  />

                  {/* ACCOUNT ACTIONS */}

                  <div className="mt-4 flex flex-wrap items-center gap-3">

                    {isValidUrl(
                      link.url,
                      link.platform
                    ) && (
                      <a
                        href={link.url.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[#087D23] px-4 py-2 text-xs font-semibold text-[#087D23] transition-colors hover:bg-[#E3F6E7]"
                      >
                        Open Account ↗
                      </a>
                    )}

                    {link.url && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          removeLink(link.id)
                        }
                        className="rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                      >
                        Remove Link
                      </button>
                    )}

                    <span className="ml-auto text-xs text-[#687085]">
                      {!link.url.trim()
                        ? "Not configured"
                        : link.is_active
                        ? "Visible when saved"
                        : "Hidden from visitors"}
                    </span>

                  </div>

                </article>

              );
            })}

          </div>

          {/* ERROR MESSAGE */}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {success && (
            <div
              role="status"
              className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-medium text-[#087D23]"
            >
              ✓ {success}
            </div>
          )}

          {/* SAVE BUTTON */}

          <div className="mt-8 flex flex-col gap-4 border-t border-[#DCE1EB] pt-6 sm:flex-row sm:items-center sm:justify-between">

            <p className="max-w-md text-xs leading-relaxed text-[#687085]">
              Save your changes before leaving this page.
              The save button saves accounts across all
              three cities.
            </p>

            <button
              type="button"
              onClick={saveLinks}
              disabled={saving || links.length !== 15}
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#087D23] px-8 py-4 text-sm font-bold text-white transition-colors hover:bg-[#06651C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving Changes..."
                : "Save All Social Media Links"}
            </button>

          </div>

        </section>

        {/* INFORMATION */}

        <div className="mt-6 rounded-xl border border-[#DCE1EB] bg-white p-5">

          <h3 className="mb-2 text-sm font-bold">
            How it works
          </h3>

          <p className="text-sm leading-relaxed text-[#687085]">
            Once the website footer is connected to this
            database, active accounts will be available
            through their respective social media icons.
            Inactive or empty accounts will not have
            clickable profile links.
          </p>

        </div>

      </div>

    </main>
  );
}
