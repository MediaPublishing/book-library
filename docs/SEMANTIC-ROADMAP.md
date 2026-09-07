# Semantic retrieval roadmap

Status: proposed  
Owner: Book Library maintainers  
Target: post-directory 0.8.x and later

Book Library currently provides a local, explainable relevance ranking over catalog metadata. It is not yet a vector database. This document defines the next optional layer without making neural embeddings a prerequisite for the core library.

## Product principles

- Local-first and opt-in. Indexing and search must continue to work without an embedding provider.
- Explainable results. Every related book, passage or category must expose the signals that produced it.
- No length bias. A long book must not appear more related merely because it contains more chunks.
- Source-grounded citations. Bibliographic matches must point to text found in the book and to an existing catalog record.
- Incremental and reversible. Users can rebuild or delete the vector index without touching source books or catalog notes.

## 1. Passage index

Split converted text at headings and paragraph boundaries, then cap chunks at a configurable token size. Store a stable content hash, book ID, chapter, paragraph range, language and embedding model version next to each vector. Adjacent overlapping chunks remain useful for recall but are collapsed when presenting results.

For any passage, show up to five similar passages:

- inside the same book, excluding the immediate neighborhood;
- across other books;
- with book, chapter, score and a short matching explanation;
- diversified with maximal marginal relevance so five near-duplicates do not occupy all slots.

## 2. Publication affinity and automatic clusters

Build a book-to-book graph from passage neighborhoods. A robust affinity score should combine:

1. the share of chunks in book A whose top-k neighbors include chunks from book B;
2. the reciprocal share from B to A;
3. the median or upper-quantile similarity of those matches, not the single best hit;
4. a minimum number of distinct chapter matches;
5. existing strong metadata signals such as shared author, category or theme.

Normalize each direction by the number of eligible chunks in its source book, then use the harmonic mean of both directions. This prevents a large publication from winning simply through chunk volume. Cluster the resulting sparse graph with a density- or community-based method and label clusters from recurring catalog terms. Suggested labels remain proposals until the user accepts them.

## 3. Literature-reference graph

For nonfiction, detect bibliography and footnote sections before generic entity extraction. Parse DOI, ISBN, title, author and year candidates, preserve the quoted source line, then resolve in this order:

1. exact DOI or ISBN match;
2. normalized title plus author/year match;
3. high-confidence fuzzy title match requiring author agreement;
4. unresolved reference, never an invented catalog link.

The detail view can then show “Referenced and in your library” separately from “Referenced but missing”. The latter may offer a normal catalog search, not an automatic download.

## Delivery slices

### Slice A: local proof

- Embed a small fixture library with a local model.
- Persist model/version metadata and rebuild on incompatibility.
- Add passage search with source navigation and top-five deduplication.
- Prove that no text leaves the device in local mode.

### Slice B: publication graph

- Add reciprocal, length-normalized publication affinity.
- Compare suggested relations against a hand-labeled fixture set.
- Require multiple independent chunk matches before creating a book edge.
- Show the strongest supporting passages for every relation.

### Slice C: citations and categories

- Parse bibliography fixtures in German and English.
- Resolve owned works with exact identifiers before fuzzy matching.
- Suggest cluster-based categories without overwriting user categories.
- Keep accept, reject and rebuild actions reversible.

## Acceptance criteria

- Existing non-vector search remains available and unchanged when embeddings are off.
- No relation can be explained solely by one coincidental passage.
- Affinity scores remain stable when a book is duplicated into more chunks with equivalent text.
- The top-five UI never shows adjacent duplicates and always links back to the source passage.
- Citation links include the original reference text and a confidence level.
- External embedding providers require a separate explicit opt-in and disclose exactly what is sent.
