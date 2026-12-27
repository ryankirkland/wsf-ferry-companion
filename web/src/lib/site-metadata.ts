import type { Metadata } from "next";

export const origin = "https://soundferries.com";

export function publicPage(path: string, title: string, description: string): Metadata {
  const url = origin + path;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Sound Ferries",
      images: [
        {
          url: origin + "/sound-ferries.png",
          width: 1200,
          height: 630,
          alt: "Sound Ferries on Puget Sound",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [origin + "/sound-ferries.png"],
    },
  };
}
