# agholamzade.github.io

Personal academic website of Ali Gholamzadeh, built with [Jekyll](https://jekyllrb.com/) and the
[al-folio](https://github.com/alshedivat/al-folio) v1.2 starter. Every push to `master` is built by
GitHub Actions and published to the `gh-pages` branch (see `.github/workflows/deploy.yml`).

## Where things live

| What                              | File(s)                                                       |
| --------------------------------- | ------------------------------------------------------------- |
| Bio, photo, home-page sections    | `_pages/about.md`, `assets/img/prof_pic.jpg`                  |
| News items                        | `_news/*.md` (one file per item)                              |
| Publications                      | `_bibliography/papers.bib` (`selected = {true}` → home page)  |
| CV page                           | `_data/cv.yml`                                                |
| Blog posts                        | `_posts/` (template: `_drafts/example-post.md`)               |
| Contact icons (email, GitHub, …)  | `_data/socials.yml`                                           |
| Site settings                     | `_config.yml`                                                 |
| Colors, fonts, layout tweaks      | `_sass/_custom.scss`                                          |

## Writing a blog post

1. Copy `_drafts/example-post.md` to `_posts/` and name it `YYYY-MM-DD-short-title.md`.
2. Edit the title, description and tags in the front matter, then write the post in Markdown
   (math with `$$ ... $$` and fenced code blocks work out of the box).
3. Commit and push. The post appears on `/blog/`, in the RSS feed, and under “Latest posts” on the home page.

## Running locally

Requires Ruby 3.3 (e.g. `brew install ruby@3.3`):

```bash
bundle install
bundle exec jekyll serve --drafts   # http://localhost:4000
```

Responsive images need ImageMagick (`brew install imagemagick`); without it, set
`imagemagick.enabled: false` in a local, uncommitted config and pass it with `--config _config.yml,_config.local.yml`.

## Theme customizations

al-folio v1 ships its layouts and styles as Ruby gems (pinned in `Gemfile`). This site overrides a few gem files:

- `assets/css/main.scss`: the gem's file plus one line that loads `_sass/_custom.scss`
- `_layouts/about.liquid`: home page layout (hero, news, latest posts, selected publications)
- `_includes/news.liquid`: news list with month/year dates

New, site-only files: `_sass/_custom.scss`, `_includes/cv_timeline.liquid`, `_pages/blog.html`.

After updating the al-folio gems, check whether the overridden files changed upstream:

```bash
bundle exec al-folio upgrade overrides audit
bundle exec al-folio upgrade overrides diff <path>   # review, then:
bundle exec al-folio upgrade overrides accept <path>
```
