// @ts-check
import { existsSync, readdirSync, readFileSync } from "node:fs";

/** @param {URL} url @returns {Record<string, string>} */
const readJson = (url) => JSON.parse(readFileSync(url, "utf8"));

/** @returns {Record<string, string>} */
export function moved() {
  const seriesDir = new URL("./content/series/", import.meta.url);
  return Object.assign(
    readJson(new URL("./redirects.json", import.meta.url)),
    ...readdirSync(seriesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/redirects.json`, seriesDir)))
      .map((d) => readJson(new URL(`${d.name}/redirects.json`, seriesDir))),
  );
}
