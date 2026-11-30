# Blich CMS editorial authoring

Use the existing CMS account to sign in. The public website uses guest comments and has no account controls.

| Task | CMS workflow |
| --- | --- |
| Write or edit an article | Open **Articles**. Enter the title, slug, excerpt and Markdown body. Choose one primary category and select reused tags. Use the editor's Split or Preview mode to inspect the draft. Save, review, then publish. Change status to Draft and save to unpublish. |
| Manage categories | Open **Administration → Editorial content → Categories**. Create a record with its name, slug and description. Smaller display-order numbers appear earlier. Categories with eligible articles appear in the Workshop automatically. |
| Manage tags | Use **Management → Tags**. Reuse an existing tag for the same concept. Use a short readable name and a slug consistently derived from that name. |
| Create a series | Use **Editorial content → Series**. Enter the name, slug, description and status. On the article's **Editorial metadata** screen, select the series and assign its order. A smaller number reads earlier. |
| Link an article | On **Editorial metadata → Article relationships and SEO**, select one or more related projects and challenges and save. Project and challenge journals update automatically. |
| Create a game or challenge | Open **Projects → New Project**. Choose **Game** or **Challenge**, enter its title, slug, short description and Markdown, and save in Draft. Both types share the slug namespace. |
| Set lifecycle and order | On the saved record's **Editorial metadata** screen, set its lifecycle. For a game, select its parent challenge and order. For a challenge, set its target. A game contributes to completion only once published and set to Released. |
| Add cover media or screenshots | Use **Media** to upload files and copy their URLs. Add each URL and meaningful alternative text in **Editorial metadata**. The media fields accept the structured examples below. |
| Add a build | In **Editorial content → Game builds**, select a published or draft game and enter a version, platform and play or download URL. Set the build to Published when it is ready. Both the project and build must be published before it appears. |
| Feature content | Enable **Featured** on the article or project. The homepage selects the most recently published featured project or challenge and up to three featured articles. The unfiltered Workshop uses the latest featured article. Publication dates and slug ordering resolve ties consistently. |
| Update studio pages | Use **Editorial content → Pages**. Edit the existing `home`, `about`, `projects`, `blog` or `contact` slot. On the Workshop, the first section title labels the series collection. Set the page to Published to display the copy. |
| Update studio branding and links | Use **Editorial content → Site settings**. Edit the studio name, tagline, footer, email, links, logo or default SEO. Individual pages and records can override SEO in their editorial controls. |
| Moderate comments | Use **Administration → Comments**. Approve, reject or mark pending comments as spam. Public views show approved entries and their names. |

Administrators manage the additional editorial metadata, taxonomy, site settings and comment moderation. Authors use the existing article and project editors, including their Markdown preview. Site changes appear on the next request. To verify a publication change, load a fresh public page and check the corresponding listing or feed.

## Authoring inputs

Use the following fields as an intermediate handoff for a writing agent. Resolve human slugs to CMS records before saving. Keep the article in Draft for review.

```yaml
title: Example title
slug: example-title
perex: A short description.
category: <existing-category-slug>
tags: [<existing-tag-name>]
series: <optional-existing-series-slug>
seriesOrder: 1
projects: [<existing-project-or-challenge-slug>]
seo:
  title: Example title
status: draft
```

Paste the body into the existing Markdown editor. In a programmatic import, look up the category UUID through `GET /public-content/categories`, then use authenticated `POST /articles` with `categoryId`, `title`, `slug`, `perex`, `content`, `tags` and `status: "draft"`. Resolve tags against `GET /tags` before passing them to keep the import from creating tags inadvertently. Resolve existing series and project references through authenticated `GET /editorial/series` and `GET /editorial/projects`. Use `PUT /editorial/metadata/articles/<id>` to attach `seriesId`, `seriesOrder`, `projectIds` and `seo`. Review the draft, then publish explicitly through the CMS.

```json
{"url":"https://example.com/image.jpg","alt":"Meaningful description","caption":"Optional caption"}
```

The screenshot field accepts a list of those objects. Page actions accept a list of objects with `label` and `url`. Settings links can also contain `description`. SEO accepts `title`, `description`, `socialImage`, `canonicalUrl` and `noIndex`.

## Apply the initial content import

Apply schema migrations through 013 to an isolated or otherwise authorized database first. The API applies versioned schema migrations at startup. Keep the one-time editorial import as a separate review step. Then run the separate import using a PostgreSQL connection configured for the intended database.

```sh
psql -X -v ON_ERROR_STOP=1 -v dry_run=true -f api-gateway/database/editorial-import/studio.sql
psql -X -v ON_ERROR_STOP=1 -v dry_run=false -f api-gateway/database/editorial-import/studio.sql
```

Add `-v editor_id=<verified-cms-editor-uuid>` if a verified owner has been selected for missing initial project drafts. Already existing records and their statuses are preserved. The import reports uncategorized articles for review. Review their existing bodies in the CMS before assigning categories. The draft import adds no fictitious builds or future roadmap articles.
