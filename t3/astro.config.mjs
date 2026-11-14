// @ts-check
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { readFileSync, writeFileSync } from "node:fs";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import rehypeNowrapInlineCode from "./src/plugins/rehype-nowrap-inline-code.mjs";
import { moved as readMoved } from "./src/moved.mjs";

const noindex = (page) => {
  try {
    const html = readFileSync(`dist${new URL(page).pathname}index.html`, "utf8");
    return /<meta name="robots" content="noindex/.test(html);
  } catch {
    return false;
  }
};

const moved = readMoved();

const netlifyRedirects = {
  name: "netlify-redirects",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const lines = Object.entries(moved).flatMap(([from, to]) => [
        `${from.replace(/\/$/, "")}  ${to}  301!`,
        `${from}  ${to}  301!`,
      ]);
      writeFileSync(new URL("_redirects", dir), lines.join("\n") + "\n");
    },
  },
};

export default defineConfig({
  site: "https://t3.at",
  redirects: Object.fromEntries(
    Object.entries(moved).map(([from, to]) => [from.replace(/\/$/, ""), to]),
  ),
  markdown: {
    shikiConfig: {
      theme: "one-dark-pro",
    },
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex, rehypeNowrapInlineCode],
    }),
  },
  integrations: [
    netlifyRedirects,
    mdx(),
    sitemap({
      filter: (page) =>
        !page.includes("/designsystem") && !page.includes("/qr") && !noindex(page),
    }),
  ],
});
