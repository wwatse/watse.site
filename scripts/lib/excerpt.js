"use strict";

/**
 * Shared markdown-body excerpt helper.
 *
 * WHY THIS EXISTS
 * ---------------
 * Both the homepage log (scripts/build.js) and the RSS feed
 * (scripts/generate-rss.js) need a one-line summary of a post. Posts may
 * declare one explicitly via the `description:` frontmatter field, but when
 * they do not, we fall back to the first ~200 characters of the body. That
 * fallback must be identical in both places, or the homepage and the feed
 * will disagree about what a post is about.
 *
 * This module is the single source of truth for that fallback.
 *
 * RULES
 * -----
 *   1. Strip the YAML-ish frontmatter block if present (--- ... ---).
 *   2. Remove markdown noise: heading hashes, emphasis / quote / code markers.
 *   3. Collapse link syntax [text](url) down to just text.
 *   4. Collapse all whitespace runs to single spaces.
 *   5. Truncate at ~200 chars on a word boundary; append an ellipsis.
 *
 * Zero dependencies. Node built-ins only.
 *
 * USAGE
 * -----
 *   const { bodyExcerpt } = require("./lib/excerpt");
 *   const summary = bodyExcerpt(rawMarkdown);
 */

const MAX_LENGTH = 200;
const MIN_WORD_BOUNDARY = 120;

/**
 * Extract a plain-text excerpt from a raw markdown post body.
 *
 * @param {string} raw  Full contents of a post's index.md (including any
 *                      frontmatter). Non-string input is coerced via String().
 * @returns {string}    A single-line, ~200-char excerpt, or "" if the body
 *                      is empty after frontmatter stripping.
 */
function bodyExcerpt(raw) {
  const lines = String(raw).split(/\r?\n/);
  let start = 0;

  // Frontmatter: opening --- on line 1, closing --- later. Skip both.
  if (lines.length > 0 && lines[0].trim() === "---") {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i].trim() === "---") {
        start = i + 1;
        break;
      }
    }
  }

  const body = lines.slice(start).join("\n").trim();
  if (!body) return "";

  const plain = body
    .replace(/^#{1,6}\s+/gm, "")             // heading markers
    .replace(/[*_`>]/g, "")                   // emphasis, code, quote markers
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")  // [text](url) -> text
    .replace(/\s+/g, " ")                     // collapse whitespace
    .trim();

  if (plain.length <= MAX_LENGTH) return plain;

  // Cut at MAX_LENGTH, then back up to a word boundary if we can.
  const cut = plain.slice(0, MAX_LENGTH);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > MIN_WORD_BOUNDARY ? cut.slice(0, lastSpace) : cut) + "\u2026";
}

module.exports = { bodyExcerpt };
