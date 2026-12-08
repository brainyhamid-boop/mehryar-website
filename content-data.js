/*
 * Public content only. Do not put draft or archived article text in this served file.
 * Knowledge articles require: id, slug, title, summary, body, image (local public/ path or null),
 * imageAlt, sources [{ title, publisher?, url (HTTPS), publishedAt? }], publishedAt,
 * lastReviewedAt and status ('published'). Dates use YYYY-MM-DD; review cannot predate publication.
 * Draft and archived records are kept out of this public payload; empty lists retain the empty state.
 * Academy and shop keep their existing content contract until those features are in scope.
 */
window.MEHRYAR_CONTENT = Object.freeze({
  academy: Object.freeze([]),
  knowledge: Object.freeze([]),
  shop: Object.freeze([])
});
