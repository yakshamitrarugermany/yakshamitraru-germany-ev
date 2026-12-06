import heroAsset from "@/assets/hero.jpg.asset.json";
import { getPublicArtists } from "@/lib/public-artists";
import type { Metadata } from "next";
import ArtistsClient from "./ArtistsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artists & Ensemble — Yakshamitraru Germany e.V.",
  description:
    "Meet the artists of Yakshamitraru Germany e.V. — vesha, bhagavata, chande and maddale performers bringing Yakshagana to European stages.",
  openGraph: {
    title: "Artists & Ensemble — Yakshamitraru Germany e.V.",
    description:
      "The performers, musicians and himmela artists of Yakshamitraru Germany e.V.",
    images: [{ url: heroAsset.url }],
  },
  twitter: {
    images: [heroAsset.url],
  },
};

export default async function ArtistsPage() {
  const artists = await getPublicArtists();
  return <ArtistsClient artists={artists} />;
}
