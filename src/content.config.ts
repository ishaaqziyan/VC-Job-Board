import { defineCollection } from "astro:content";
import { z } from "zod";
import { file } from "astro/loaders";

const httpUrl = z.url({ protocol: /^https?$/i });

const boards = defineCollection({
  loader: file("src/data/boards.json"),
  schema: z.object({
    title: z.string().min(1),
    url: httpUrl,
    image: z
      .string()
      .refine(
        (value) => value === "/monad.png" || /^https:\/\//i.test(value),
        "must be an HTTPS image URL or /monad.png",
      ),
    description: z.string().optional(),
  }),
});

// src/data/jobs.json is written by scripts/fetch-getro-jobs.mjs and wraps
// the array in { fetchedAt, boards, jobs }; unwrap it for the loader.
//
// The Getro API occasionally returns malformed companyLogo values (e.g. bare
// paths, empty strings, or relative URLs). We sanitise them in the parser so
// bad data from the API becomes null instead of failing the build.
function sanitiseLogo(value: unknown): string | null {
  if (!value || typeof value !== "string") return null;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

const jobs = defineCollection({
  loader: file("src/data/jobs.json", {
    parser: (text) =>
      (JSON.parse(text).jobs as Array<Record<string, unknown>>).map((job) => ({
        ...job,
        companyLogo: sanitiseLogo(job.companyLogo),
      })),
  }),
  schema: z.object({
    title: z.string().min(1),
    company: z.string().nullable(),
    companyLogo: httpUrl.nullable(),
    location: z.string().nullable(),
    remote: z.boolean(),
    url: httpUrl,
    postedAt: z.string().nullable(),
    board: z.object({ id: z.string(), title: z.string() }),
  }),
});

export const collections = { boards, jobs };
